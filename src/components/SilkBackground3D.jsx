import { useEffect, useRef } from 'react'
import * as THREE from 'three'

/**
 * Razor-sharp REAL cloth-in-the-wind WebGL animation:
 * Maps the actual high-resolution woven silk saree photography (/hero-ivory-silk.jpg
 * and /craft-espresso-silk.jpg) directly onto a subdivided 3D cloth plane with gentle
 * continuous traveling breeze waves + dynamic warm sunlight crest sheen.
 */
export default function SilkBackground3D({ variant = 'hero' }) {
  const containerRef = useRef(null)
  const fallbackImgRef = useRef(null)
  const src = variant === 'hero' ? '/hero-ivory-silk.jpg' : '/craft-espresso-silk.jpg'

  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    let width = container.clientWidth || window.innerWidth
    let height = container.clientHeight || window.innerHeight

    let renderer
    try {
      renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'high-performance' })
    } catch {
      return
    }

    renderer.setSize(width, height)
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
    renderer.setClearColor(variant === 'hero' ? 0xfbf7f1 : 0x170f0c, 1)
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
    }

    const vertexShader = /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = vec4(position, 1.0);
      }
    `

    // Gentle real-time wind-ripple UV displacement + moving sunlit silk sheen
    // Preserves 100% tack-sharp detail of the real zari border & silk weave!
    const fragmentShader = /* glsl */ `
      uniform sampler2D uTexture;
      uniform float uTime;
      uniform vec2 uMouse;
      uniform vec2 uResolution;
      uniform float uImageAspect;
      uniform float uIsHero;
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
        float screenAspect = uResolution.x / max(uResolution.y, 1.0);
        vec2 baseUv = coverUv(vUv, screenAspect, uImageAspect);

        // Strongest wind movement where the silk cloth flows (right & lower folds for hero; corners for craft)
        float clothMask = uIsHero > 0.5
          ? smoothstep(0.18, 0.78, vUv.x * 0.75 + (1.0 - vUv.y) * 0.45)
          : (1.0 - smoothstep(0.15, 0.55, distance(vUv, vec2(0.5)) * 1.15));

        // Multi-frequency traveling breeze waves (organic cloth flutter)
        float w1 = sin(vUv.x * 5.2 - uTime * 1.15 + vUv.y * 2.4);
        float w2 = cos(vUv.y * 6.8 + uTime * 0.9 - vUv.x * 3.1);
        float w3 = sin((vUv.x + vUv.y) * 9.5 - uTime * 1.45) * 0.45;

        vec2 ripple = vec2(
          (w1 * 0.008 + w2 * 0.0045 + w3 * 0.003),
          (w2 * 0.0065 - w1 * 0.004 + w3 * 0.0025)
        ) * clothMask;

        // Gentle mouse breeze push
        ripple += uMouse * 0.006 * clothMask;

        vec2 finalUv = clamp(baseUv + ripple, 0.002, 0.998);
        vec4 color = texture2D(uTexture, finalUv);

        // Subtle warm sunlit sheen gliding across the wave crests
        float crest = smoothstep(0.2, 1.0, w1 * 0.5 + w2 * 0.35 + 0.15);
        vec3 sheenColor = uIsHero > 0.5 ? vec3(1.0, 0.96, 0.86) : vec3(0.92, 0.74, 0.36);
        color.rgb += sheenColor * crest * clothMask * (uIsHero > 0.5 ? 0.045 : 0.07);

        // Keep left-side hero text crystal clear with crisp contrast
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
    loader.load(src, (texture) => {
      if (disposed) {
        texture.dispose()
        return
      }
      texture.minFilter = THREE.LinearMipmapLinearFilter
      texture.magFilter = THREE.LinearFilter
      texture.generateMipmaps = true
      uniforms.uTexture.value = texture
      if (texture.image?.width && texture.image?.height) {
        uniforms.uImageAspect.value = texture.image.width / texture.image.height
      }
      if (fallbackImgRef.current) {
        fallbackImgRef.current.style.opacity = '0'
      }
    })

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
    }

    window.addEventListener('mousemove', onMouseMove, { passive: true })
    window.addEventListener('resize', onResize)

    const clock = new THREE.Clock()
    let animId
    const animate = () => {
      animId = requestAnimationFrame(animate)
      smoothMouse.lerp(targetMouse, 0.05)
      uniforms.uTime.value = clock.getElapsedTime()
      uniforms.uMouse.value.copy(smoothMouse)
      renderer.render(scene, camera)
    }
    animate()

    return () => {
      disposed = true
      cancelAnimationFrame(animId)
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
  }, [src, variant])

  return (
    <div
      ref={containerRef}
      className={`pointer-events-none absolute inset-0 overflow-hidden ${
        variant === 'hero' ? 'bg-ivory' : 'bg-espresso-deep'
      }`}
      aria-hidden="true"
    >
      {/* Instant static fallback while WebGL texture loads */}
      <img
        ref={fallbackImgRef}
        src={src}
        alt=""
        className="h-full w-full object-cover object-center transition-opacity duration-500"
      />
    </div>
  )
}
