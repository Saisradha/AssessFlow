type Point = { x: number; y: number; z: number }
type Color = [number, number, number]
type Mesh = {
  positions: Float32Array
  indices: Uint16Array
  color: Color
}
type Accessor = { bufferView: number; count: number }
type LogoAsset = {
  accessors: Accessor[]
  bufferViews: { byteOffset: number }[]
  meshes: { primitives: { attributes: { POSITION: number }; indices: number; material: number }[] }[]
  materials: { pbrMetallicRoughness: { baseColorFactor: number[] } }[]
}

export async function loadCollegeLogo(signal: AbortSignal): Promise<Mesh[]> {
  const response = await fetch('/art/geethanjali-college.glb', { signal })
  if (!response.ok) throw new Error('Could not load the college logo')
  const buffer = await response.arrayBuffer()
  const header = new DataView(buffer)
  const jsonLength = header.getUint32(12, true)
  const spec: LogoAsset = JSON.parse(new TextDecoder().decode(new Uint8Array(buffer, 20, jsonLength)))
  const binaryOffset = 28 + jsonLength
  const offset = (accessor: Accessor) => binaryOffset + spec.bufferViews[accessor.bufferView].byteOffset
  // The bundled model uses indexed triangles and tightly packed position accessors.
  return spec.meshes[0].primitives.map(primitive => {
    const position = spec.accessors[primitive.attributes.POSITION]
    const indices = spec.accessors[primitive.indices]
    const color = spec.materials[primitive.material].pbrMetallicRoughness.baseColorFactor
      .slice(0, 3).map(x => 255 * (x <= .0031308 ? 12.92 * x : 1.055 * x ** (1 / 2.4) - .055)) as Color
    return {
      positions: new Float32Array(buffer, offset(position), position.count * 3),
      indices: new Uint16Array(buffer, offset(indices), indices.count),
      color,
    }
  })
}

function packColor(color: Color, brightness: number, highlight = 0) {
  const channel = (base: number) => Math.min(255, Math.round(base * brightness + highlight))
  return 0xff000000 | (channel(color[2]) << 16) | (channel(color[1]) << 8) | channel(color[0])
}

export function createLogoRenderer(ctx: CanvasRenderingContext2D, meshes: Mesh[]) {
  const parts = meshes.map(mesh => ({
    ...mesh,
    projected: Array.from({ length: mesh.positions.length / 3 }, () => ({ x: 0, y: 0, z: 0 })),
  }))
  let image: ImageData
  let colors: Uint32Array
  let depth: Float32Array

  function triangle(a: Point, b: Point, c: Point, color: number) {
    const ux = b.x - a.x, uy = b.y - a.y
    const vx = c.x - a.x, vy = c.y - a.y
    const area = ux * vy - uy * vx
    if (Math.abs(area) < .00001) return
    const dzdx = ((b.z - a.z) * vy - (c.z - a.z) * uy) / area
    const dzdy = (ux * (c.z - a.z) - vx * (b.z - a.z)) / area
    const width = image.width
    let top = a, middle = b, bottom = c
    if (top.y > middle.y) [top, middle] = [middle, top]
    if (middle.y > bottom.y) [middle, bottom] = [bottom, middle]
    if (top.y > middle.y) [top, middle] = [middle, top]

    // Fill pixel centres and keep the nearest surface through letter counters and cutouts.
    const lastRow = Math.min(image.height, Math.ceil(bottom.y - .5))
    for (let y = Math.max(0, Math.ceil(top.y - .5)); y < lastRow; y++) {
      const row = y + .5
      const from = row < middle.y ? top : middle
      const to = row < middle.y ? middle : bottom
      const x1 = top.x + (bottom.x - top.x) * ((row - top.y) / (bottom.y - top.y))
      const x2 = from.x + (to.x - from.x) * ((row - from.y) / (to.y - from.y))
      const first = Math.max(0, Math.ceil(Math.min(x1, x2) - .500001))
      const end = Math.min(width, Math.ceil(Math.max(x1, x2) - .499999))
      let z = a.z + dzdx * (first + .5 - a.x) + dzdy * (row - a.y)
      for (let i = y * width + first, stop = y * width + end; i < stop; i++, z += dzdx) {
        if (z > depth[i]) {
          depth[i] = z
          colors[i] = color
        }
      }
    }
  }

  return (yaw: number, pitch: number) => {
    if (!image || image.width !== ctx.canvas.width || image.height !== ctx.canvas.height) {
      image = ctx.createImageData(ctx.canvas.width, ctx.canvas.height)
      colors = new Uint32Array(image.data.buffer)
      depth = new Float32Array(colors.length)
    }
    colors.fill(0)
    depth.fill(-Infinity)
    const cy = Math.cos(yaw), sy = Math.sin(yaw)
    const cp = Math.cos(pitch), sp = Math.sin(pitch)
    // Fit the complete lockup even when a visitor tilts the long wordmark vertically.
    const verticalExtent = Math.abs(sy * sp) + .635 * Math.abs(cp) + .04 * Math.abs(sp * cy)
    const scale = Math.min(image.width * .444, image.height * .405 / verticalExtent)
    for (const { positions, indices, projected, color } of parts) {
      for (let i = 0; i < projected.length; i++) {
        const x = positions[i * 3], y = positions[i * 3 + 1], z = positions[i * 3 + 2]
        const rotatedZ = -x * sy + z * cy
        projected[i].x = image.width / 2 + (x * cy + z * sy) * scale
        projected[i].y = image.height * .48 - (y * cp - rotatedZ * sp) * scale
        projected[i].z = (y * sp + rotatedZ * cp) * scale
      }
      const faceColor = packColor(color, .88 + .12 * Math.abs(cy * cp))
      for (let i = 0; i < indices.length; i += 3) {
        const ia = indices[i], ib = indices[i + 1], ic = indices[i + 2]
        const a = projected[ia], b = projected[ib], c = projected[ic]
        let surface = faceColor
        if (positions[ia * 3 + 2] !== positions[ib * 3 + 2] || positions[ia * 3 + 2] !== positions[ic * 3 + 2]) {
          const ux = b.x - a.x, uy = b.y - a.y, uz = b.z - a.z
          const vx = c.x - a.x, vy = c.y - a.y, vz = c.z - a.z
          const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx
          const length = Math.hypot(nx, ny, nz) || 1
          const light = Math.max(0, (.5 * nx + .7 * ny - .5 * nz) / length)
          surface = packColor(color, .75 + .35 * light, 14 + 44 * light)
        }
        triangle(a, b, c, surface)
      }
    }
    ctx.putImageData(image, 0, 0)
  }
}
