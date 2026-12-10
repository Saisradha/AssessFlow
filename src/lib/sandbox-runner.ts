import { Sandbox } from '@vercel/sandbox'

interface Toolchain {
  filename: string
  compile?: string
  execute: string
}

// Commands are fixed here. Student source and inputs are passed as files.
const toolchains: Record<string, Toolchain> = {
  javascript: {filename:'answer.cjs', execute:'node answer.cjs'},
  python: {filename:'answer.py', execute:'python3 answer.py'},
  c: {filename:'answer.c',compile:'gcc -std=c17 answer.c -lm -o answer',execute:'./answer'},
  cpp: {filename:'answer.cpp',compile:'g++ -std=c++17 answer.cpp -o answer',execute:'./answer'},
  java: {filename:'Main.java',compile:'javac Main.java',execute:'java -Xmx192m Main'},
  csharp: {filename:'Program.cs',compile:'mcs Program.cs -out:answer.exe',execute:'mono answer.exe'},
}

export async function runSandboxCases(snapshotId:string, language:string, code:string, inputs:string[]) {
  const chain = toolchains[language]
  if (!chain) throw new Error('Unsupported language')
  if (language === 'javascript') code += "\nif(typeof solve==='function'){const answer=solve(require('fs').readFileSync(0,'utf8'));if(answer!=null)console.log(answer)}"
  if (language === 'python') code += "\nif callable(globals().get('solve')):\n    import sys\n    answer=solve(sys.stdin.read())\n    if answer is not None: print(answer)"
  const sandbox = await Sandbox.create({
    region:'bom1',source:{type:'snapshot',snapshotId},networkPolicy:'deny-all',
    persistent:false, resources:{vcpus:1}, timeout:50000,
  })
  try {
    const cwd = '/tmp/assessflow'
    const setup = await sandbox.runCommand('mkdir',['-p',cwd])
    if (setup.exitCode !== 0) throw new Error('Sandbox initialization failed')
    await sandbox.writeFiles([{path:cwd+'/'+chain.filename,content:code}])
    // Bound disk output and wall time in the isolated VM. Only return a short diagnostic.
    async function execute(command:string, seconds:number, inputFile?:string) {
      const script = 'ulimit -f 64; timeout -k 1s ' + seconds + 's ' + command +
        (inputFile ? ' < input.txt' : ' < /dev/null') +
        ' > output.txt 2> errors.txt; status=$?; head -c 8192 output.txt; head -c 2048 errors.txt >&2; exit "$status"'
      const job = await sandbox.runCommand({cmd:'bash',args:['-c',script],cwd})
      const actualOutput = (await job.stdout()).trim()
      const diagnostic = (await job.stderr()).trim()
      const error = job.exitCode === 0 ? undefined : diagnostic || (job.exitCode === 124 ? 'Time limit exceeded' : 'Program exited with status '+job.exitCode)
      return {actualOutput,error}
    }
    if (chain.compile) {
      const result = await execute(chain.compile,10)
      if (result.error) return inputs.map(()=>result)
    }
    const results = []
    for (const input of inputs) {
      await sandbox.writeFiles([{path:cwd+'/input.txt',content:input}])
      results.push(await execute(chain.execute,3,'input.txt'))
    }
    return results
  } finally {
    await sandbox.stop()
  }
}
