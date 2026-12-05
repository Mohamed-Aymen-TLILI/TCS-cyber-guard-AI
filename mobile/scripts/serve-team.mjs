import {createTeamServer} from './team-server.mjs';
import {networkInterfaces} from 'node:os';
const port=Number(process.env.TEAM_PORT||8082);
const server=createTeamServer({backend:process.env.TEAM_BACKEND_URL||'http://127.0.0.1:8080'});
server.listen(port,'0.0.0.0',()=>{
 console.log('TCS Shield — team test server (keep this terminal open)');
 for(const addresses of Object.values(networkInterfaces()))for(const address of addresses||[])
  if(address.family==='IPv4'&&!address.internal)console.log(`http://${address.address}:${port}`);
});
server.on('error',error=>{console.error(error.code==='EADDRINUSE'?'Team port already in use. Stop the existing team server first.':'Team server failed to start.');process.exitCode=1;});
