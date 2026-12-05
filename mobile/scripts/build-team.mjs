import {spawn} from 'node:child_process';
const build=spawn(process.execPath,['node_modules/expo/bin/cli','export','--platform','web','--output-dir','dist-team','--max-workers','2'],{
 stdio:'inherit',env:{...process.env,EXPO_PUBLIC_API_URL:'same-origin'}
});
build.on('exit',code=>{process.exitCode=code??1;});
