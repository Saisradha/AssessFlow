import { afterEach, describe, expect, it, vi } from 'vitest'
import { runCase } from './code-runner'

afterEach(() => vi.unstubAllGlobals())

describe('runner failures and grading', () => {
  it('retries a container startup failure before scoring the case', async () => {
    const fetch = vi.fn()
      .mockResolvedValueOnce(Response.json({ status: '1', program_error: 'OCI runtime error: crun: clone: Resource temporarily unavailable' }))
      .mockResolvedValueOnce(Response.json({ status: '0', program_output: '42\n' }))
    vi.stubGlobal('fetch', fetch)
    await expect(runCase('c', 'source', 'input')).resolves.toEqual({actualOutput:'42',error:undefined})
    expect(fetch).toHaveBeenCalledTimes(2)
  })

  it('reports an unavailable service without producing a grade', async () => {
    vi.stubGlobal('fetch', vi.fn().mockImplementation(() => Promise.resolve(new Response('', {status:503}))))
    await expect(runCase('java','source','')).rejects.toThrow('Compiler HTTP 503')
  })

  it('returns a student compilation error without retrying it', async () => {
    const fetch = vi.fn().mockResolvedValue(Response.json({status:'1',compiler_error:'Syntax error'}))
    vi.stubGlobal('fetch',fetch)
    await expect(runCase('csharp','invalid','')).resolves.toMatchObject({error:'Syntax error'})
    expect(fetch).toHaveBeenCalledTimes(1)
  })
})
