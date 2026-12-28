"use strict";

const SIZE_LIMIT=500*1024;
function publicRobotsURL(input){
    const value=input.trim();
    if(!value)throw new Error("Enter your website address, for example example.com.");
    const url=new URL(/^[a-z][a-z0-9+.-]*:\/\//i.test(value)?value:"https://"+value);
    const host=url.hostname.toLowerCase();
    if(!["http:","https:"].includes(url.protocol)||url.username||url.password||url.port||!host.includes(".")||/^\d+(?:\.\d+){3}$/.test(host)||host.includes(":")||/\.(local|localhost|internal|test|invalid|example)$/.test(host)||host.endsWith("."))throw new Error("Enter a public website domain without a port, username or password.");
    return new URL("/robots.txt",url.origin);
}
function explainRobots(raw){
    if(new TextEncoder().encode(raw).length>SIZE_LIMIT)throw new Error("This file exceeds 500 KiB; ask your developer to review it.");
    if(/^\s*(?:<!doctype|<html|<\?xml|<body)/i.test(raw))throw new Error("This appears to be a web page, not a robots.txt file.");
    const groups=[],maps=[],unknown=[],bad=[];
    let group=null,seenRules=false;
    for (const line of raw.replace(/^\uFEFF/,"").split(/\r?\n/)){
        const clean=line.split("#")[0].trim();
        if(!clean)continue;
        const match=clean.match(/^([^:]+):\s*(.*)$/);
        if(!match){bad.push(clean);continue;}
        const key=match[1].trim().toLowerCase(),value=match[2].trim();
        if(key==="user-agent"){
            if(!value||!/^(\*|[a-z_-]+)$/i.test(value)){bad.push(clean);continue;}
            if(!group||seenRules){group={agents:[],rules:[]};groups.push(group);seenRules=false;}
            group.agents.push(value);
        }else if(key==="allow"||key==="disallow"){
            if(!group){bad.push(clean);continue;}
            seenRules=true;
            if(value&&!value.startsWith("/")){bad.push(clean);continue;}
            if(value)group.rules.push({key,value});
        }else if(key==="sitemap"){
            try{const u=new URL(value);if(!["http:","https:"].includes(u.protocol)||!u.hostname||u.username||u.password||u.hash)throw Error();maps.push(value);}catch{bad.push(clean);}
        }else unknown.push(clean);
    }
    const blocks=groups.reduce((sum,g)=>sum+g.rules.filter(r=>r.key==="disallow").length,0);
    const rootRules=groups.flatMap(g=>g.rules.filter(r=>r.key==="disallow"&&["/","/*","/**","/*$"].includes(r.value)).map(()=>g.agents.join(", ")));
    const explanations=[],recommendations=[];
    if(rootRules.length)recommendations.push("Review immediately: broad blocking rules were found for "+[...new Set(rootRules)].join(", ")+". These may prevent important pages from being crawled, depending on Allow exceptions and crawler-specific rules.");
    if(bad.length)recommendations.push("Some lines may be invalid or misplaced. Ask a developer to review them before changing the file.");
    if(unknown.length)recommendations.push("Other directives were detected. Not all crawlers interpret these the same way; don't remove them without checking.");
    if(!maps.length)recommendations.push("No sitemap URL is listed. Add a known, valid sitemap if your platform provides one; a sitemap can also be submitted separately to search engines.");
    if(blocks&&!rootRules.length)recommendations.push("Check that important public pages, scripts and styles are not accidentally covered by any restrictions.");
    if(groups.length>1)recommendations.push("Crawler-specific groups can behave differently from all-crawler rules. Review the groups separately.");
    if(!recommendations.length)recommendations.push("No obvious broad restriction or formatting concern found in this basic review. Keep the file if it matches your crawl goals.");
    for(const g of groups){
        explanations.push(g.agents.join(", ") + ": "+(g.agents.includes("*")?"general crawler group":"rules for the listed crawler(s)")+".");
        if(!g.rules.length)explanations.push("No paths restricted by this group.");
        for(const r of g.rules)explanations.push((r.key==="allow"?"Allows crawling of paths matching ":"Asks crawlers not to request paths matching ")+r.value+".");
    }
    for(const map of maps)explanations.push("Lists sitemap: "+map+". This tool has not verified its contents.");
    if(!groups.length)explanations.push("No crawler groups were recognized. An empty file generally specifies no crawling restrictions.");
    for(const x of [...bad,...unknown])explanations.push("Review unrecognized or invalid line: "+x);
    return {groups:groups.length,blocks,maps:maps.length,rootRules,bad:bad.length,unknown:unknown.length,needsReview:!!(rootRules.length||bad.length||unknown.length||!maps.length||blocks),explanations,recommendations};
}
const platformHelp={
    unknown:["Keep your existing rules until you know how your website is hosted. Ask your website provider where robots.txt is managed; don't replace it blindly.",""],
    shopify:["Shopify generates a default robots.txt for stores. Usually you should retain those rules. If a specific problem requires a change, ask your developer to customize robots.txt.liquid while preserving Shopify's default groups.","https://help.shopify.com/en/manual/promoting-marketing/seo/editing-robots-txt"],
    wordpress:["WordPress or your SEO plugin may manage robots.txt. Check your search-engine visibility settings and SEO plugin configuration before editing the file; back up existing rules.","https://wordpress.org/documentation/article/search-engine-optimization/"],
    wix:["Wix provides a robots.txt management tool. Keep its existing rules unless you have a specific reason to change them. Review editing instructions and verify the published file afterward.","https://support.wix.com/en/article/editing-your-sites-robotstxt-file"],
    custom:["Back up an existing robots.txt. For a new site, save a plain-text file named robots.txt at the root of the correct host, deploy it and open /robots.txt to verify. If you use a hosting platform that generates the file, follow its settings instead.","https://developers.google.com/crawling/docs/robots-txt/create-robots-txt"]
};
if(typeof document!=="undefined")document.addEventListener("DOMContentLoaded",()=>{
    const $=id=>document.getElementById(id);
    let controller=null,requestId=0;
    function mode(advanced){
        $("beginner-mode").setAttribute("aria-pressed",String(!advanced));
        $("advanced-mode").setAttribute("aria-pressed",String(advanced));
        $("beginner-panel").hidden=advanced;$("advanced-panel").hidden=!advanced;
    }
    $("beginner-mode").addEventListener("click",()=>mode(false));
    $("advanced-mode").addEventListener("click",()=>mode(true));
    function updatePlatform(){
        const [advice,link]=platformHelp[$("platform").value]||platformHelp.unknown;
        $("platform-advice").textContent=advice;$("platform-link").hidden=!link;
        if(link)$("platform-link").href=link;else $("platform-link").removeAttribute("href");
    }
    $("platform").addEventListener("change",updatePlatform);updatePlatform();
    function status(message,error=false){$("check-status").textContent=message;$("check-status").className="notice"+(error?" warn":"");}
    function list(id,items){
        const ul=$(id);ul.replaceChildren();
        for(const text of items.slice(0,60)){const li=document.createElement("li");li.textContent=text;ul.append(li);}
        if(items.length>60){const li=document.createElement("li");li.textContent="Additional lines are available in the original file below.";ul.append(li);}
    }
    function show(raw,source){
        const result=explainRobots(raw);
        $("assessment").hidden=false;
        $("assessment-label").textContent=result.needsReview?"Review recommended":"No obvious issue in basic review";
        $("assessment-label").className="assessment-label"+(result.needsReview?" review":"");
        $("assessment-summary").textContent=result.rootRules.length?"One or more crawler groups have broad blocking rules. Do not remove or replace existing instructions without understanding their purpose.":result.blocks?"Some paths are restricted. This can be normal, especially on online stores.": "No explicit Disallow paths were found.";
        $("groups-count").textContent=String(result.groups);$("blocks-count").textContent=String(result.blocks);$("maps-count").textContent=String(result.maps);
        list("rule-explanation",result.explanations);list("recommendations",result.recommendations);
        $("original-file").textContent=raw||"(Empty file)";
        status(source);$("manual-help").hidden=true;
    }
    function cancel(){requestId++;if(controller)controller.abort();controller=null;$("check-site").disabled=false;}
    function clearResult(){cancel();$("assessment").hidden=true;$("manual-help").hidden=true;$("original-file").textContent="";status("Enter your website address to get started.");}
    $("website").addEventListener("input",clearResult);
    $("check-form").addEventListener("submit",async event=>{
        event.preventDefault();cancel();const id=requestId;$("assessment").hidden=true;$("manual-help").hidden=true;
        let url;
        try{url=publicRobotsURL($("website").value);}catch(e){status(e.message==="Invalid URL"?"Enter a valid public website address.":e.message,true);return;}
        $("open-file").href=url.href;$("manual-help").hidden=false;
        $("check-site").disabled=true;status("Checking "+url.href+"…");
        controller=new AbortController();const activeController=controller;const timer=setTimeout(()=>activeController.abort(),10000);
        try{
            const response=await fetch(url.href,{mode:"cors",credentials:"omit",referrerPolicy:"no-referrer",signal:activeController.signal,cache:"no-store"});
            if(id!==requestId)return;
            if(response.status===404){status("The website returned 404 for this URL. No file was found at this address; verify the preferred domain and platform before creating one.",true);return;}
            if(!response.ok){throw new Error("The website returned HTTP "+response.status+".");}
            if(/text\/html/i.test(response.headers.get("content-type")||""))throw new Error("The website returned a web page rather than plain text.");
            const reader=response.body?.getReader();if(!reader)throw new Error("No readable response.");
            let size=0,raw="";const decoder=new TextDecoder();
            try{while(true){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>SIZE_LIMIT){await reader.cancel();throw new Error("This file exceeds 500 KiB.");}raw+=decoder.decode(value,{stream:true});}raw+=decoder.decode();}finally{reader.releaseLock();}
            if(id!==requestId)return;
            show(raw,"Read the public robots.txt from "+url.origin+".");
        }catch(e){
            if(id===requestId){status("Automatic check could not read this file. The website may restrict cross-site requests, be unavailable, or return an unsupported response. Open it manually and paste or upload the text.",true);$("paste-details").open=true;}
        }finally{clearTimeout(timer);if(id===requestId){$("check-site").disabled=false;controller=null;}}
    });
    $("explain-file").addEventListener("click",()=>{
        cancel();$("assessment").hidden=true;
        try{show($("existing-file").value,"Reviewed the text you provided (not verified against the live website).");}catch(e){status(e.message,true);}
    });
    $("upload-file").addEventListener("change",async()=>{
        const file=$("upload-file").files[0];if(!file)return;
        if(file.size>SIZE_LIMIT){status("This file exceeds 500 KiB.",true);return;}
        cancel();const id=requestId;$("assessment").hidden=true;
        try{const raw=await file.text();if(id!==requestId)return;$("existing-file").value=raw;show(raw,"Reviewed your uploaded text file (not verified against the live website).");}catch(e){if(id===requestId)status(e.message,true);}
    });
    function invalidateStarter(){$("starter-result").hidden=true;$("starter-status").textContent="";}
    $("starter-map").addEventListener("input",invalidateStarter);
    $("platform").addEventListener("change",invalidateStarter);
    $("make-starter").addEventListener("click",()=>{
        if(["shopify","wix","wordpress","unknown"].includes($("platform").value)){
            invalidateStarter();$("starter-status").textContent="Check your platform's existing file first. If your site is self-managed and genuinely has no existing file, select Custom website / other to generate a starter.";return;
        }
        try{$("starter-output").value=createRobots([{agent:"*",blocked:"",allowed:""}],$("starter-map").value).output;$("starter-result").hidden=false;$("starter-status").textContent="Starter created. Review before publishing; this is not a replacement recommendation.";}catch(e){invalidateStarter();$("starter-status").textContent=e.message;}
    });
    $("copy-starter").addEventListener("click",async()=>{
        try{await navigator.clipboard.writeText($("starter-output").value);$("starter-status").textContent="Starter copied.";}catch{$("starter-output").focus();$("starter-output").select();$("starter-status").textContent="Text selected. Press Ctrl+C or Command+C."; }
    });
    $("download-starter").addEventListener("click",()=>{
        const url=URL.createObjectURL(new Blob([$("starter-output").value],{type:"text/plain;charset=utf-8"}));
        const a=document.createElement("a");a.href=url;a.download="robots.txt";document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);$("starter-status").textContent="Download started.";
    });
});
