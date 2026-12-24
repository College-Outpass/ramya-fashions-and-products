import { useEffect, useRef } from 'react'
import * as THREE from 'three'

const BORDER_THEMES = {
  gold: {
    body: [1.0, 1.0, 1.0],
    border: [0.83, 0.66, 0.29],
    strength: 0.0, // Original untouched antique gold hero silk
    sheen: [1.0, 0.96, 0.86],
    veil: '251, 247, 241',
  },
  lotus: {
    body: [1.0, 0.955, 0.965],
    border: [0.82, 0.24, 0.42], // Lotus Rose zari border
    strength: 0.92,
    sheen: [1.0, 0.86, 0.9],
    veil: '253, 244, 246',
  },
  emerald: {
    body: [0.945, 0.99, 0.965],
    border: [0.1, 0.44, 0.3], // Bottle / Emerald Green zari border
    strength: 0.95,
    sheen: [0.84, 0.98, 0.91],
    veil: '242, 249, 245',
  },
  plum: {
    body: [0.975, 0.95, 0.995],
    border: [0.54, 0.16, 0.56], // Royal Plum / Magenta zari border
    strength: 0.94,
    sheen: [0.95, 0.86, 1.0],
    veil: '248, 243, 251',
  },
  peacock: {
    body: [0.94, 0.985, 0.995],
    border: [0.09, 0.47, 0.56], // Peacock Teal zari border
    strength: 0.95,
    sheen: [0.84, 0.97, 1.0],
    veil: '241, 248, 250',
  },
}

/**
 * Razor-sharp REAL cloth-in-the-wind WebGL animation:
 * Maps the actual high-resolution woven silk saree photography (/hero-ivory-silk.jpg
 * and /craft-espresso-silk.jpg) directly onto a 3D cloth plane with gentle continuous
 * traveling breeze waves + dynamic colored metallic zari border recoloring per section.
 * Automatically pauses rendering when scrolled off-screen for silky 60fps everywhere.
 */
export default function SilkBackground3D({
  variant = 'hero',
  borderTheme = 'gold',
  mirrorX = false,
  veilOpacity = 0,
}) {
  const containerRef = useRef(null)
  const fallbackImgRef = useRef(null)
  const src = variant === 'hero' ? '/hero-ivory-silk.jpg' : '/craft-espresso-silk.jpg'
  const theme = BORDER_THEMES[borderTheme] || BORDER_THEMES.gold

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
      uMirrorX: { value: mirrorX ? 1.0 : 0.0 },
      uBodyTint: { value: new THREE.Vector3(...theme.body) },
      uBorderTint: { value: new THREE.Vector3(...theme.border) },
      uTintStrength: { value: theme.strength },
      uSheenColor: { value: new THREE.Vector3(...theme.sheen) },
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
      uniform float uMirrorX;
      uniform vec3 uBodyTint;
      uniform vec3 uBorderTint;
      uniform float uTintStrength;
      uniform vec3 uSheenColor;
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

        // Strongest wind movement where the silk cloth flows
        float clothMask = uIsHero > 0.5
          ? smoothstep(0.14, 0.78, coord.x * 0.75 + (1.0 - coord.y) * 0.45)
          : (1.0 - smoothstep(0.15, 0.55, distance(coord, vec2(0.5)) * 1.15));

        // Multi-frequency traveling breeze waves
        float w1 = sin(coord.x * 4.8 - uTime * 1.25 + coord.y * 2.2);
        float w2 = cos(coord.y * 6.2 + uTime * 0.95 - coord.x * 2.8);
        float w3 = sin((coord.x + coord.y) * 9.0 - uTime * 1.55) * 0.45;

        vec2 ripple = vec2(
          (w1 * 0.011 + w2 * 0.006 + w3 * 0.0035),
          (w2 * 0.009 - w1 * 0.005 + w3 * 0.003)
        ) * clothMask;

        ripple += uMouse * 0.006 * clothMask;

        vec2 finalUv = clamp(baseUv + ripple, 0.002, 0.998);
        vec4 color = texture2D(uTexture, finalUv);

        // Recolor antique gold zari border cleanly to section theme while keeping silk weave crisp
        if (uTintStrength > 0.01 && uIsHero > 0.5) {
          float lum = dot(color.rgb, vec3(0.299, 0.587, 0.114));
          float warmth = max(0.0, color.r - color.b);
          float zariMask = smoothstep(0.065, 0.24, warmth) * (1.0 - smoothstep(0.84, 0.96, lum) * 0.42);
          float foldMask = (1.0 - smoothstep(0.58, 0.88, lum)) * 0.32 * clothMask;
          float totalMask = clamp(max(zariMask, foldMask), 0.0, 1.0);

          vec3 tintedBody = color.rgb * uBodyTint;
          // Preserve woven light/dark contrast inside the colored zari border
          vec3 coloredZari = uBorderTint * (0.42 + lum * 0.95);
          // Metallic highlight glint across ridges
          coloredZari += vec3(0.18, 0.16, 0.13) * smoothstep(0.58, 0.88, lum) * zariMask;
          color.rgb = mix(tintedBody, mix(color.rgb, coloredZari, 0.88), totalMask * uTintStrength);
        }

        // Subtle sunlit sheen gliding across the wave crests
        float crest = smoothstep(0.2, 1.0, w1 * 0.5 + w2 * 0.35 + 0.15);
        vec3 sheenColor = uIsHero > 0.5 ? uSheenColor : vec3(0.92, 0.74, 0.36);
        color.rgb += sheenColor * crest * clothMask * (uIsHero > 0.5 ? 0.055 : 0.07);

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
  }, [src, variant, borderTheme, mirrorX])

  // Subtle CSS fallback hue filter matching border theme before WebGL initializes
  const fallbackFilter =
    variant !== 'hero' || borderTheme === 'gold'
      ? undefined
      : borderTheme === 'lotus'
        ? 'hue-rotate(-45deg) saturate(1.45)'
        : borderTheme === 'emerald'
          ? 'hue-rotate(105deg) saturate(1.3)'
          : borderTheme === 'plum'
            ? 'hue-rotate(-95deg) saturate(1.35)'
            : borderTheme === 'peacock'
              ? 'hue-rotate(155deg) saturate(1.35)'
              : undefined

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
        style={fallbackFilter ? { filter: fallbackFilter } : undefined}
      />
      {variant === 'hero' && veilOpacity > 0 && (
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background: `linear-gradient(180deg, rgba(${theme.veil}, ${Math.min(0.65, veilOpacity + 0.16)}) 0%, rgba(${theme.veil}, ${veilOpacity}) 18%, rgba(${theme.veil}, ${veilOpacity}) 82%, rgba(${theme.veil}, ${Math.min(0.65, veilOpacity + 0.16)}) 100%)`,
          }}
        />
      )}
    </div>
  )
}
