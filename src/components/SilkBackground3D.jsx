import { useEffect, useRef } from 'react'
import * as THREE from 'three'

/**
 * Razor-sharp REAL cloth-in-the-wind WebGL animation:
 * Maps your actual high-resolution silk drape photography directly onto a WebGL shader
 * plane with organic multi-frequency traveling breeze waves, subtle mouse breeze push,
 * and gliding sunlit sheen. Automatically pauses rendering off-screen for smooth 60fps.
 */
export default function SilkBackground3D({
  variant = 'hero',
  src: srcProp,
  waveSide = 'right', // 'right' | 'left' (side of the *source image* where the silk folds sit)
  mirrorX = false,
  veilOpacity = 0,
  veilColor = '252, 248, 241',
  borderOpacity = 1, // 1 = full border strength; 0.35 = soft 35% colored border while cream silk stays 100%
}) {
  const containerRef = useRef(null)
  const fallbackImgRef = useRef(null)
  const src = srcProp || (variant === 'hero' ? '/silk-gold.jpg' : '/craft-espresso-silk.jpg')

  useEffect(() => {
    const container = containerRef.current
    const fallback = fallbackImgRef.current
    if (!container) return

    let width = container.clientWidth || window.innerWidth
    let height = container.clientHeight || window.innerHeight

    let renderer
    try {
      renderer = new THREE.WebGLRenderer({
        alpha: true,
        antialias: true,
        powerPreference: 'high-performance',
      })
    } catch {
      return
    }

    renderer.setSize(width, height)
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
    renderer.setClearColor(0x000000, 0)
    renderer.domElement.style.position = 'absolute'
    renderer.domElement.style.inset = '0'
    renderer.domElement.style.width = '100%'
    renderer.domElement.style.height = '100%'
    renderer.domElement.style.zIndex = '0'
    container.appendChild(renderer.domElement)

    const scene = new THREE.Scene()
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 10)
    camera.position.z = 2

    const loader = new THREE.TextureLoader()
    const uniforms = {
      uTexture: { value: null },
      uTime: { value: 0 },
      uMouse: { value: new THREE.Vector2(0, 0) },
      uResolution: { value: new THREE.Vector2(width, height) },
      uImageAspect: { value: 16 / 9 },
      uIsHero: { value: variant === 'hero' ? 1.0 : 0.0 },
      uWaveLeft: { value: waveSide === 'left' ? 1.0 : 0.0 },
      uMirrorX: { value: mirrorX ? 1.0 : 0.0 },
      uBorderOpacity: { value: borderOpacity },
    }

    const vertexShader = /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = vec4(position, 1.0);
      }
    `

    const fragmentShader = /* glsl */ `
      uniform sampler2D uTexture;
      uniform float uTime;
      uniform vec2 uMouse;
      uniform vec2 uResolution;
      uniform float uImageAspect;
      uniform float uIsHero;
      uniform float uWaveLeft;
      uniform float uMirrorX;
      uniform float uBorderOpacity;
      varying vec2 vUv;

      vec2 coverUv(vec2 uv, float screenAspect, float imageAspect) {
        vec2 s = vec2(1.0);
        if (screenAspect > imageAspect) {
          s.y = imageAspect / screenAspect;
        } else {
          s.x = screenAspect / imageAspect;
        }
        return (uv - 0.5) * s + 0.5;
      }

      void main() {
        vec2 coord = vec2(uMirrorX > 0.5 ? (1.0 - vUv.x) : vUv.x, vUv.y);
        float screenAspect = uResolution.x / max(uResolution.y, 1.0);
        vec2 baseUv = coverUv(coord, screenAspect, uImageAspect);

        // Concentrate breeze motion where the embroidered silk folds sit
        float sideAxis = uWaveLeft > 0.5 ? (1.0 - coord.x) : coord.x;
        float clothMask = uIsHero > 0.5
          ? smoothstep(0.14, 0.72, sideAxis * 0.78 + (1.0 - coord.y) * 0.42)
          : (1.0 - smoothstep(0.15, 0.55, distance(coord, vec2(0.5)) * 1.15));

        // Organic multi-frequency traveling breeze waves
        float dir = uWaveLeft > 0.5 ? 1.0 : -1.0;
        float w1 = sin(coord.x * 4.8 * dir - uTime * 1.25 + coord.y * 2.2);
        float w2 = cos(coord.y * 6.2 + uTime * 0.95 - coord.x * 2.8 * dir);
        float w3 = sin((coord.x + coord.y) * 9.0 - uTime * 1.55) * 0.45;

        vec2 ripple = vec2(
          (w1 * 0.011 + w2 * 0.006 + w3 * 0.0035),
          (w2 * 0.009 - w1 * 0.005 + w3 * 0.003)
        ) * clothMask;

        ripple += uMouse * 0.006 * clothMask;

        vec2 finalUv = clamp(baseUv + ripple, 0.002, 0.998);
        vec4 color = texture2D(uTexture, finalUv);

        // Soften ONLY the saturated colored embroidered border while keeping cream silk body at 100%
        if (uBorderOpacity < 0.99 && uIsHero > 0.5) {
          float maxC = max(color.r, max(color.g, color.b));
          float minC = min(color.r, min(color.g, color.b));
          float sat = maxC - minC;
          float lum = dot(color.rgb, vec3(0.299, 0.587, 0.114));
          // Cream silk folds stay low-sat (< 0.16); pink/green/purple/teal borders are high-sat
          float borderMask = smoothstep(0.14, 0.34, sat);
          vec3 softNeutral = mix(vec3(lum * 1.03, lum * 0.98, lum * 0.92), vec3(0.97, 0.94, 0.89), 0.48);
          vec3 softenedBorder = mix(softNeutral, color.rgb, uBorderOpacity);
          color.rgb = mix(color.rgb, softenedBorder, borderMask);
        }

        // Subtle warm sunlit crest sheen gliding across the silk waves
        float crest = smoothstep(0.2, 1.0, w1 * 0.5 + w2 * 0.35 + 0.15);
        vec3 sheenColor = uIsHero > 0.5 ? vec3(1.0, 0.97, 0.9) : vec3(0.92, 0.74, 0.36);
        color.rgb += sheenColor * crest * clothMask * (uIsHero > 0.5 ? 0.045 : 0.07);

        gl_FragColor = color;
      }
    `

    const geo = new THREE.PlaneGeometry(2, 2)
    const mat = new THREE.ShaderMaterial({
      uniforms,
      vertexShader,
      fragmentShader,
      depthTest: false,
      depthWrite: false,
    })
    const mesh = new THREE.Mesh(geo, mat)
    scene.add(mesh)

    let disposed = false
    let inView = true
    let animId = null
    const clock = new THREE.Clock()

    const renderOnce = () => {
      if (!uniforms.uTexture.value || disposed) return
      renderer.render(scene, camera)
    }

    loader.load(
      src,
      (texture) => {
        if (disposed) {
          texture.dispose()
          return
        }
        texture.minFilter = THREE.LinearFilter
        texture.magFilter = THREE.LinearFilter
        texture.generateMipmaps = false
        texture.wrapS = THREE.ClampToEdgeWrapping
        texture.wrapT = THREE.ClampToEdgeWrapping
        texture.needsUpdate = true

        uniforms.uTexture.value = texture
        if (texture.image?.width && texture.image?.height) {
          uniforms.uImageAspect.value = texture.image.width / texture.image.height
        }
        if (fallback) fallback.style.opacity = '0'
        renderOnce()
      },
      undefined,
      () => {
        if (fallback) fallback.style.opacity = '1'
      }
    )

    const targetMouse = new THREE.Vector2(0, 0)
    const smoothMouse = new THREE.Vector2(0, 0)

    const onMouseMove = (e) => {
      targetMouse.x = (e.clientX / window.innerWidth) * 2 - 1
      targetMouse.y = -(e.clientY / window.innerHeight) * 2 + 1
    }

    const onResize = () => {
      if (!container) return
      width = container.clientWidth || window.innerWidth
      height = container.clientHeight || window.innerHeight
      renderer.setSize(width, height)
      uniforms.uResolution.value.set(width, height)
      renderOnce()
    }

    window.addEventListener('mousemove', onMouseMove, { passive: true })
    window.addEventListener('resize', onResize)

    const animate = () => {
      animId = null
      if (disposed || !inView) return
      if (uniforms.uTexture.value) {
        smoothMouse.lerp(targetMouse, 0.05)
        uniforms.uTime.value = clock.getElapsedTime()
        uniforms.uMouse.value.copy(smoothMouse)
        renderer.render(scene, camera)
      }
      animId = requestAnimationFrame(animate)
    }

    const observer =
      typeof IntersectionObserver !== 'undefined'
        ? new IntersectionObserver(
            (entries) => {
              const visible = entries.some((entry) => entry.isIntersecting)
              inView = visible
              if (visible && animId === null && !disposed) {
                animId = requestAnimationFrame(animate)
              } else if (!visible && animId !== null) {
                cancelAnimationFrame(animId)
                animId = null
              }
            },
            { rootMargin: '240px 0px' }
          )
        : null

    if (observer) observer.observe(container)
    animId = requestAnimationFrame(animate)

    return () => {
      disposed = true
      if (animId !== null) cancelAnimationFrame(animId)
      observer?.disconnect()
      window.removeEventListener('mousemove', onMouseMove)
      window.removeEventListener('resize', onResize)
      if (uniforms.uTexture.value) uniforms.uTexture.value.dispose()
      geo.dispose()
      mat.dispose()
      renderer.dispose()
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement)
      }
    }
  }, [src, variant, waveSide, mirrorX, borderOpacity])

  return (
    <div
      ref={containerRef}
      className={`pointer-events-none absolute inset-0 overflow-hidden ${
        variant === 'hero' ? 'bg-ivory' : 'bg-espresso-deep'
      }`}
      aria-hidden="true"
    >
      <img
        ref={fallbackImgRef}
        src={src}
        alt=""
        className={`h-full w-full object-cover object-center transition-opacity duration-500 ${
          mirrorX ? '-scale-x-100' : ''
        }`}
      />
      {variant === 'hero' && veilOpacity > 0 && (
        <div
          className="pointer-events-none absolute inset-0 z-10"
          style={{
            background: `linear-gradient(180deg, rgba(${veilColor}, ${Math.min(0.92, veilOpacity + 0.1)}) 0%, rgba(${veilColor}, ${veilOpacity}) 16%, rgba(${veilColor}, ${veilOpacity}) 84%, rgba(${veilColor}, ${Math.min(0.92, veilOpacity + 0.1)}) 100%)`,
          }}
        />
      )}
    </div>
  )
}
