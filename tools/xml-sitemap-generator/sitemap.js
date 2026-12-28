"use strict";
const MAX_URLS=5000,MAX_BYTES=3*1024*1024,NS="http://www.sitemaps.org/schemas/sitemap/0.9";
function getOrigin(input){
    const raw=input.trim();
    if(!raw)throw Error("Enter your website address first.");
    let url;try{url=new URL(/^[a-z][a-z0-9+.-]*:\/\//i.test(raw)?raw:"https://"+raw);}catch{throw Error("Enter a valid website address.");}
    const host=url.hostname.toLowerCase();
    if(!["http:","https:"].includes(url.protocol)||url.username||url.password||url.port||!host.includes(".")||/^\d+(?:\.\d+){3}$/.test(host)||host.includes(":")||/\.(local|localhost|internal|test|invalid|example)$/.test(host)||host.endsWith("."))throw Error("Enter a public website domain without a port or credentials.");
    return url.origin;
}
function normalise(value,origin){
    if(!value||/[\u0000-\u0020\u007f]/u.test(value))throw Error("contains spaces or control characters; encode spaces as %20");
    if(!/^https?:\/\//i.test(value)&&!(value.startsWith("/")&&!value.startsWith("//")))throw Error("use a full HTTP(S) URL or a path starting with /");
    const u=new URL(value,origin);
    if(u.origin!==origin||u.username||u.password)throw Error("must use the website's exact domain and protocol");
    const fragment=!!u.hash;u.hash="";
    if(u.href.length>=2048)throw Error("URL is too long (must be under 2,048 characters)");
    return {url:u.href,fragment};
}
function validate(raw,origin){
    const lines=raw.split(/\r?\n/).map(s=>s.trim()).filter(Boolean);
    const result={urls:[],errors:[],duplicates:0,fragments:0,total:lines.length};const seen=new Set();
    if(lines.length>MAX_URLS*3){result.errors.push("Too many entries. Reduce the list before generating.");return result;}
    for(let i=0;i<lines.length;i++){
        try{const item=normalise(lines[i],origin);if(item.fragment)result.fragments++;if(seen.has(item.url)){result.duplicates++;continue;}seen.add(item.url);result.urls.push(item.url);}
        catch(e){result.errors.push("Entry "+(i+1)+": "+lines[i].slice(0,140)+" — "+e.message);}
    }
    if(result.urls.length>MAX_URLS)result.errors.push("This generator supports "+MAX_URLS+" unique URLs. Split larger lists into separate sitemaps.");
    return result;
}
function escapeXML(s){return s.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&apos;");}
function makeXML(urls){
    return '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="'+NS+'">\n'+urls.map(u=>"  <url>\n    <loc>"+escapeXML(u)+"</loc>\n  </url>").join("\n")+"\n</urlset>\n";
}
function parseXML(raw){
    if(new TextEncoder().encode(raw).length>MAX_BYTES)throw Error("XML exceeds this tool's 3 MiB import limit.");
    if(/<!DOCTYPE|<!ENTITY/i.test(raw))throw Error("DTD and entity declarations are not supported.");
    const doc=new DOMParser().parseFromString(raw,"application/xml");
    if(doc.querySelector("parsererror"))throw Error("This is not well-formed XML.");
    const root=doc.documentElement;
    if(root.namespaceURI!==NS||!["urlset","sitemapindex"].includes(root.localName))throw Error("Use a standard XML sitemap or sitemap index.");
    const kind=root.localName,tag=kind==="urlset"?"url":"sitemap";
    const urls=[];
    for(const item of root.children){if(item.localName!==tag||item.namespaceURI!==NS)continue;const loc=[...item.children].find(c=>c.localName==="loc"&&c.namespaceURI===NS);if(!loc||!loc.textContent.trim())throw Error("A "+tag+" entry is missing a location.");urls.push(loc.textContent.trim());if(urls.length>MAX_URLS)throw Error("Import contains more than "+MAX_URLS+" entries.");}
    return {kind,urls};
}
if(typeof document!=="undefined")document.addEventListener("DOMContentLoaded",()=>{
    const $=id=>document.getElementById(id);
    let controller=null,epoch=0,valid=false;
    function announce(id,message,error=false){$(id).textContent=message;if(id.endsWith("status")&&["discovery-status","validation-status"].includes(id))$(id).className="notice"+(error?" warn":"");}
    function invalidate(){
        valid=false;$("output").value="";$("copy").disabled=$("download").disabled=true;$("feedback").textContent="";
        $("validation-status").textContent="Review the URL list, then generate your sitemap.";$("validation-status").className="notice";$("validation-errors").hidden=true;
        for(const id of ["url-count","removed-count","error-count"])$(id).textContent="0";
    }
    function cancel(){epoch++;controller?.abort();controller=null;$("find").disabled=false;}
    $("website").addEventListener("input",()=>{cancel();invalidate();$("manual-path").hidden=true;announce("discovery-status","Enter your website address or add URLs manually.");});
    $("urls").addEventListener("input",invalidate);
    function appendURLs(urls){
        const old=$("urls").value.split(/\r?\n/).map(s=>s.trim()).filter(Boolean);
        const all=[...new Set([...old,...urls])];
        if(all.length>MAX_URLS)throw Error("The combined list exceeds "+MAX_URLS+" entries. Review or split the existing list.");
        $("urls").value=all.join("\n");invalidate();return all.length-old.length;
    }
    $("website-form").addEventListener("submit",async e=>{
        e.preventDefault();cancel();const id=epoch;let origin;
        try{origin=getOrigin($("website").value);}catch(err){announce("discovery-status",err.message,true);return;}
        $("open-sitemap").href=origin+"/sitemap.xml";$("manual-path").hidden=true;$("find").disabled=true;announce("discovery-status","Looking for a public sitemap…");
        controller=new AbortController();const active=controller,timer=setTimeout(()=>active.abort(),22000);
        let urls=[],note="",skipped=0,failure="";
        try{
            const response=await fetch("/api/seo-discovery",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({kind:"sitemap",origin}),signal:active.signal});
            const data=await response.json().catch(()=>({error:"Discovery is temporarily unavailable. Try again."}));
            if(!response.ok)throw Error(data.error||"Discovery temporarily unavailable.");
            if(data.origin!==origin){
                const host=value=>new URL(value).hostname.replace(/^www\./,"");
                if(host(data.origin)!==host(origin))throw Error("Different website domain.");
                origin=getOrigin(data.origin);$("website").value=origin;$("open-sitemap").href=origin+"/sitemap.xml";
            }
            skipped=data.skipped||0;
            if(data.source==="homepage"){urls=data.urls;note="Found homepage links only (not a full site crawl).";}
            else {
                for(const raw of data.documents||[]){
                    try{const parsed=parseXML(raw);if(parsed.kind!=="urlset"||urls.length+parsed.urls.length>MAX_URLS){skipped++;continue;}urls.push(...parsed.urls);}catch{skipped++;}
                }
                note="Found URLs in the public sitemap."+(skipped?" Some sitemap files could not be imported; review the original.":"");
            }
        }catch(err){failure=active.signal.aborted?"Discovery timed out.":err.message;}
        if(id!==epoch){clearTimeout(timer);return;}
        clearTimeout(timer);controller=null;$("find").disabled=false;
        if(!urls.length){announce("discovery-status","Automatic discovery could not read any pages. "+(failure||"The site may restrict access or exceed the discovery limit.")+" Open the existing sitemap and paste or import URLs below.",true);$("manual-path").hidden=false;return;}
        const approved=validate(urls.join("\n"),origin);if(!approved.urls.length){announce("discovery-status","No matching site URLs found. Verify your website's preferred domain.",true);$("manual-path").hidden=false;return;}
        try{const added=appendURLs(approved.urls);generate();announce("discovery-status",note+" Added "+added+" URL"+(added===1?"":"s")+". "+(valid?"Draft XML is ready. Review the page list before downloading.":"Review or correct the page list before generating XML.")+(approved.errors.length?" URLs outside the website or malformed entries were omitted.":""),!!(skipped||approved.errors.length));if(skipped)$("manual-path").hidden=false;}
        catch(err){announce("discovery-status",err.message,true);}
    });
    function importXML(raw){
        try{
            const result=parseXML(raw);if(result.kind==="sitemapindex"){
                announce("import-status","This is a sitemap index, not a list of pages. Open its child sitemap URLs and import each URL sitemap separately.");return;
            }
            const origin=getOrigin($("website").value);
            const checked=validate(result.urls.join("\n"),origin);
            if(checked.errors.length)throw Error("Some XML URLs do not match the selected website or are invalid. Check the original file and preferred domain.");
            const added=appendURLs(checked.urls);announce("import-status","Imported "+added+" additional page URLs. Existing sitemap metadata is not carried over.");
        }catch(e){announce("import-status",e.message);}
    }
    $("import").addEventListener("click",()=>importXML($("xml-input").value));
    $("xml-upload").addEventListener("change",async()=>{const file=$("xml-upload").files[0];if(!file)return;if(file.size>MAX_BYTES){announce("import-status","File exceeds the 3 MiB import limit.");return;}try{const raw=await file.text();$("xml-input").value=raw;importXML(raw);}catch{announce("import-status","Cannot read this file.");}});
    function generate(){
        invalidate();let origin;try{origin=getOrigin($("website").value);}catch(e){announce("validation-status",e.message,true);return;}
        const result=validate($("urls").value,origin);
        $("url-count").textContent=result.urls.length;$("removed-count").textContent=result.duplicates;$("error-count").textContent=result.errors.length;
        const ul=$("validation-errors");ul.replaceChildren();ul.hidden=!result.errors.length;
        for(const error of result.errors.slice(0,10)){const li=document.createElement("li");li.textContent=error;ul.append(li);}
        if(result.errors.length>10){const li=document.createElement("li");li.textContent="And "+(result.errors.length-10)+" more. Review all entries.";ul.append(li);}
        if(result.errors.length){announce("validation-status","Fix the invalid entries before downloading your sitemap.",true);return;}
        if(!result.urls.length){announce("validation-status","Add at least one public page URL.",true);return;}
        $("output").value=makeXML(result.urls);valid=true;$("copy").disabled=$("download").disabled=false;
        announce("validation-status","XML generated successfully. URL format checked; page availability and indexing eligibility have not been verified."+(result.fragments?" Removed "+result.fragments+" URL fragment(s).":""));
    }
    $("generate").addEventListener("click",generate);
    $("reset").addEventListener("click",()=>{cancel();$("website").value="";$("urls").value="";$("xml-input").value="";$("xml-upload").value="";$("manual-path").hidden=true;announce("import-status","");announce("discovery-status","Enter your website address or add your page URLs below.");invalidate();});
    $("copy").addEventListener("click",async()=>{if(!valid)return;try{await navigator.clipboard.writeText($("output").value);announce("feedback","XML copied.");}catch{$("output").focus();$("output").select();announce("feedback","Text selected. Press Ctrl+C or Command+C.");}});
    $("download").addEventListener("click",()=>{if(!valid)return;const url=URL.createObjectURL(new Blob([$("output").value],{type:"application/xml;charset=utf-8"}));const a=document.createElement("a");a.href=url;a.download="sitemap.xml";document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);announce("feedback","Sitemap download started.");});
});
