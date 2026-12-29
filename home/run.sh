#!/bin/sh
# Finds the calendar connector's address (it holds no secret) and runs one check
cd "$(dirname "$0")" || exit 1
CALENDAR_URL=$(sprite-env connectors list | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>{const c=(JSON.parse(s).connections||[]).find(c=>/calendar\.google\.com/.test(JSON.stringify(c)));if(c)console.log(c.gateway_base_url+"/basic.ics")})')
export CALENDAR_URL
exec node home.js
