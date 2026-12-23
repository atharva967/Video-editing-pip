#!/usr/bin/env bash
# still.sh OUT.jpg FRAME...  -> contact sheet from the real compositions
set -e; out=$1; shift; cd "$(dirname "$0")/.."; T=$(mktemp -d); CH=$(ls -d /opt/pw-browsers/chromium_headless_shell-*/*/chrome-headless-shell | head -1)
node -e '
const {bundle}=require("@remotion/bundler"),{selectComposition,renderStill,openBrowser}=require("@remotion/renderer");(async()=>{const [T,CH,...f]=process.argv.slice(1);
const serveUrl=await bundle({entryPoint:require("path").resolve("src/index.ts")});const b=await openBrowser("chrome",{browserExecutable:CH});const composition=await selectComposition({serveUrl,id:"ColdCallReel",puppeteerInstance:b});
for(const x of f)await renderStill({serveUrl,composition,frame:+x,output:`${T}/${x}.jpeg`,imageFormat:"jpeg",scale:.5,puppeteerInstance:b,timeoutInMilliseconds:90000});await b.close({silent:true});require("fs").rmSync(serveUrl,{recursive:true,force:true})})().catch(e=>{console.error(e);process.exit(1)})' "$T" "$CH" "$@"
python3 - "$out" "$T" "$@" <<'P'
import sys; from PIL import Image
o,t,*f=sys.argv[1:]; c=min(len(f),6); r=(len(f)+c-1)//c; s=Image.new("RGB",(c*340,r*604))
for k,x in enumerate(f): s.paste(Image.open(f"{t}/{x}.jpeg").convert("RGB").resize((340,604)),(k%c*340,k//c*604))
s.save(o,quality=88)
P
rm -rf "$T"
