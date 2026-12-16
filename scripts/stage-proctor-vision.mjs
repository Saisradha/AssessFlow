import { cp, readdir } from 'node:fs/promises'

const source = new URL('../node_modules/@mediapipe/tasks-vision/wasm/', import.meta.url)
const target = new URL('../public/proctor-vision/', import.meta.url)
for (const file of await readdir(source)) {
  if (/\.wasm$|\.js$/.test(file)) await cp(new URL(file, source), new URL(file, target))
}
