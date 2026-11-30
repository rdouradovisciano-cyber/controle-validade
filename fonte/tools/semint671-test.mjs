import { chromium } from "playwright-core";
import http from "node:http"; import fs from "node:fs"; import path from "node:path";
const D=path.resolve(process.argv[3]||"dist");
const srv=http.createServer((q,r)=>{let f=path.join(D,q.url.split("?")[0]);if(f.endsWith("/"))f+="index.html";if(!fs.existsSync(f)){r.writeHead(404);return r.end()}
let b=fs.readFileSync(f);if(/\.(html|js)$/.test(f))b=Buffer.from(b.toString().replace(/login:\s*\{\s*email:[^}]*\}/g,"login: null"));
r.writeHead(200,{"content-type":{".html":"text/html",".js":"text/javascript",".css":"text/css"}[path.extname(f)]||"application/octet-stream"});r.end(b)}).listen(0);
const br=await chromium.launch({executablePath:process.env.CHROME||"/opt/pw-browsers/chromium"});
const pg=await br.newPage({viewport:{width:411,height:860}});const errs=[];pg.on("pageerror",e=>errs.push(e.message));
await pg.addInitScript(()=>{if(localStorage.getItem("__ini"))return;localStorage.setItem("__ini","1");localStorage.setItem("validamais-perfil","Admin");localStorage.setItem("validamais-operador",JSON.stringify("T"));
localStorage.setItem("validamais-produtos-v1",JSON.stringify([
{id:"1",name:"Banana prata kg",category:"FLV",barcode:"111",expiry:"2026-12-20",quantity:3},
{id:"2",name:"Tomate italiano kg",category:"FLV",codigo_balanca:"55",expiry:"2026-12-21",quantity:2},
{id:"3",name:"Maçã gala kg",category:"FLV",codigo_doacao:"MG1",expiry:"2026-12-22",quantity:2},
{id:"4",name:"Alface crespa",category:"FLV",expiry:"2026-12-22",quantity:2},
{id:"5",name:"Presunto",category:"Perecíveis",barcode:"3"}]))});
await pg.goto(`http://localhost:${srv.address().port}/`);await pg.waitForTimeout(2500);
await pg.click("#moreBtn");await pg.click("#mnSaude");await pg.waitForTimeout(500);
const t=await pg.evaluate(()=>{const m=document.querySelector("#saudeModal");return m?m.innerText:"(sem modal)"});
console.log(t.split("\n").filter(Boolean).slice(0,40).join(" | "));console.log("erros:",errs);await br.close();srv.close();
