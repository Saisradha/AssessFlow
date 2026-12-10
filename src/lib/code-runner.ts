const compilers: Record<string, string> = {
  javascript: 'nodejs-20.17.0', python: 'cpython-3.15.2', java: 'openjdk-jdk-21+35',
  c: 'gcc-13.2.0-c', cpp: 'gcc-13.2.0', csharp: 'mono-6.12.0.199',
}

export async function runCase(language: string, code: string, input: string) {
  if (!Object.prototype.hasOwnProperty.call(compilers, language)) throw new Error('Unsupported language')
  if (language === 'javascript') code += "\nif(typeof solve==='function'){const result=solve(require('fs').readFileSync(0,'utf8'));if(result!=null)console.log(result)}"
  if (language === 'python') code += "\nif callable(globals().get('solve')):\n    import sys\n    value = solve(sys.stdin.read())\n    if value is not None: print(value)"
  const body = JSON.stringify({compiler: compilers[language], code, stdin: input, save: false})
  const result = await compile(body)
  return {
    actualOutput: String(result.program_output ?? '').trim(),
    error: String(result.status) === '0' && !result.signal ? undefined :
      String(result.compiler_error || result.program_error || result.signal || 'Execution failed').slice(0,2000),
  }
}

interface CompileResult {
  status?: string | number
  signal?: string
  program_output?: string
  compiler_error?: string
  program_error?: string
}

async function compile(body: string): Promise<CompileResult> {
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const response = await fetch('https://wandbox.org/api/compile.json', {
        method: 'POST', headers: {'Content-Type':'application/json'}, cache: 'no-store',
        signal: AbortSignal.timeout(24000), body,
      })
      if (!response.ok) throw new Error('Compiler HTTP ' + response.status)
      const result: CompileResult = await response.json()
      const diagnostic = String(result.compiler_error || result.program_error || '')
      if (/OCI runtime error|unable to start container|failed to (create|start) (container|sandbox)|crun: clone: Resource temporarily unavailable/i.test(diagnostic)) {
        throw new Error('Compiler container temporarily unavailable')
      }
      if (result.status == null && !result.signal) throw new Error('Incomplete compiler response')
      return result
    } catch (error) {
      if (attempt === 1) throw error
      // Queue time and transient HTTP errors vary on the shared compiler.
      await new Promise(resolve => setTimeout(resolve, 750 + Math.random() * 500))
    }
  }
  throw new Error('Compiler unavailable')
}
