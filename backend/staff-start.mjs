import {spawn} from 'node:child_process';
const mode=process.argv[2];
if(!['local','cloud'].includes(mode))throw Error('Choose local or cloud');
const child=spawn(process.execPath,['--env-file-if-exists=.env','backend/server.mjs'],{stdio:'inherit',env:{...process.env,KAD_STAFF:mode}});
for(const signal of ['SIGTERM','SIGINT'])process.on(signal,()=>child.kill(signal));
child.on('exit',code=>{process.exitCode=code??1;});
