"use strict";
const F=(id,label,kind="text",required=false,extra={})=>({id,label,kind,required,...extra});
const url=(id,label,required=false)=>F(id,label,"url",required,{placeholder:"https://example.com/"});
const desc=F("description","Description","textarea",false,{full:true,placeholder:"Describe the actual content of this page."});
const website=url("url","Page URL",true);
const image=url("image","Image URL");
const currencyOptions=["INR","USD","EUR","GBP","AED","AUD","CAD","SGD","JPY","SAR","CHF","NZD","CNY","HKD","ZAR","KWD","QAR","OMR","BHD","MYR","THB","IDR","BRL","MXN","SEK","NOK","DKK","PLN","KRW","PHP"];
const types={
  LocalBusiness:{help:"For a real business with a physical location. Enter the location and contact details shown on the business page.",fields:[
    F("subtype","Business type","select",true,{options:[["LocalBusiness","Local business (general)"],["ProfessionalService","Professional service"],["Store","Retail store"],["Restaurant","Restaurant"],["HairSalon","Hair salon"],["Hotel","Hotel"],["Dentist","Dentist"],["AutoRepair","Auto repair"]]}),F("name","Business name","text",true),website,desc,image,url("logo","Logo URL"),F("telephone","Public telephone","tel"),F("street","Street address","text",true),F("city","City / locality","text",true),F("region","State / region"),F("postal","Postal code"),F("country","Country code","text",true,{placeholder:"IN",help:"Two-letter country code, e.g. IN, US, GB."})],sample:{subtype:"ProfessionalService",name:"Example Studio",url:"https://example.com/contact",description:"A local creative studio.",image:"https://example.com/studio.jpg",logo:"https://example.com/logo.png",street:"1 Example Street",city:"Example City",region:"Example Region",postal:"10001",country:"IN"}},
  Organization:{help:"For an organization or brand. Use its official name, website, logo and genuine public profiles.",fields:[F("name","Organization name","text",true),website,desc,url("logo","Logo URL"),F("telephone","Public telephone","tel"),F("sameAs","Official social profile URLs","textarea",false,{full:true,placeholder:"https://www.linkedin.com/company/example",help:"One full public profile URL per line."})],sample:{name:"Example Studio",url:"https://example.com/",description:"An independent creative studio.",logo:"https://example.com/logo.png"}},
  Product:{help:"For a single product page with a real price and availability. This generates a basic Product and Offer; it does not invent ratings or reviews.",fields:[F("name","Product name","text",true),website,F("description","Product description","textarea",true,{full:true}),url("image","Product image URL",true),F("brand","Brand name"),F("sku","SKU"),F("price","Price (numbers only)","text",true,{inputmode:"decimal",placeholder:"1299.00"}),F("currency","Currency","select",true,{options:currencyOptions.map(c=>[c,c])}),F("availability","Availability","select",true,{options:[["InStock","In stock"],["OutOfStock","Out of stock"],["PreOrder","Pre-order"],["BackOrder","Backorder"],["LimitedAvailability","Limited availability"],["SoldOut","Sold out"],["Discontinued","Discontinued"]]} )],sample:{name:"Example cotton tote",url:"https://example.com/products/cotton-tote",description:"A reusable cotton tote with two handles.",image:"https://example.com/tote.jpg",brand:"Example Studio",sku:"TOTE-01",price:"1299.00",currency:"INR",availability:"InStock"}},
  FAQPage:{help:"For a page containing genuine questions and answers visible to visitors. FAQ markup is not a guaranteed rich result; Google limits FAQ rich-result eligibility.",fields:[website],repeat:"faq",sample:{url:"https://example.com/faq"},sampleEntries:[{question:"How do I contact you?",answer:"Use the contact form on our website."},{question:"Where can I find your services?",answer:"Visit our services page."}]},
  Article:{help:"For a published article or blog post. Use the real headline, author, dates and representative image.",fields:[F("subtype","Article type","select",true,{options:[["Article","Article"],["BlogPosting","Blog post"],["NewsArticle","News article"]]}),F("name","Headline","text",true,{full:true}),website,desc,url("image","Article image URL",true),F("authorType","Author type","select",true,{options:[["Person","Person"],["Organization","Organization"]]}),F("author","Author name","text",true),url("authorUrl","Author profile URL"),F("published","Date published","date",true),F("modified","Date modified","date"),F("publisher","Publisher name"),url("publisherLogo","Publisher logo URL")],sample:{subtype:"BlogPosting",name:"A guide to organizing your workspace",url:"https://example.com/blog/workspace-guide",description:"A practical guide for a tidy workspace.",image:"https://example.com/workspace.jpg",authorType:"Person",author:"Alex Example",authorUrl:"https://example.com/authors/alex",published:"2026-01-10",publisher:"Example Studio"}},
  BreadcrumbList:{help:"For the navigation path that users see on a page, from the parent category to the current page. Add at least two items in order.",fields:[],repeat:"breadcrumb",sample:{},sampleEntries:[{name:"Home",url:"https://example.com/"},{name:"Services",url:"https://example.com/services/"},{name:"Design",url:"https://example.com/services/design/"}]},
  Service:{help:"For a real service offered by a business. General Service markup is useful descriptive data; it is not a dedicated Google rich-result type.",fields:[F("name","Service name","text",true),website,desc,F("serviceType","Service category"),F("provider","Provider / business name","text",true),url("providerUrl","Provider website"),F("area","Area served","text",false,{placeholder:"Kochi, Kerala"}),image],sample:{name:"Website design",url:"https://example.com/services/web-design",description:"Design and development of responsive websites.",serviceType:"Web design",provider:"Example Studio",providerUrl:"https://example.com/",area:"Example City"}},
  Person:{help:"For a page describing a real person. Use their public name and professional details. Person markup alone does not guarantee enhanced Google results.",fields:[F("name","Full name","text",true),website,desc,image,F("jobTitle","Job title"),F("worksFor","Organization"),F("sameAs","Official profile URLs","textarea",false,{full:true,placeholder:"https://example.com/profile",help:"One full public profile URL per line."})],sample:{name:"Alex Example",url:"https://example.com/about/alex",description:"A designer at Example Studio.",jobTitle:"Designer",worksFor:"Example Studio",image:"https://example.com/alex.jpg"}}
};
const repeatFields={faq:[F("question","Question","text",true),F("answer","Answer (plain text)","textarea",true)],breadcrumb:[F("name","Page name","text",true),url("url","Page URL",true)]};
const minimum={faq:1,breadcrumb:2};
const MAX_ENTRIES=10;
function clean(v){return typeof v==="string"?v.trim():"";}
function checkedURL(v,label){
  let u;try{u=new URL(v);}catch{throw Error(label+": enter a full URL starting with https:// or http://.");}
  if(!["https:","http:"].includes(u.protocol)||u.username||u.password||!u.hostname||u.hostname==="localhost"||/[\u0000-\u0020\u007f]/u.test(v))throw Error(label+": enter a public HTTP(S) URL without credentials or spaces.");
  return u.href;
}
function checkedDate(v,label){
  if(!/^\d{4}-\d{2}-\d{2}$/.test(v)||!Number.isFinite(Date.parse(v+"T00:00:00Z"))||new Date(v+"T00:00:00Z").toISOString().slice(0,10)!==v)throw Error(label+": enter a valid date.");
  return v;
}
function read(field,value){
  const v=clean(value);
  if(!v&&field.required)throw Error("Enter "+field.label.toLowerCase()+".");
  if(!v)return "";
  if(v.length>(field.kind==="textarea"?4000:2048))throw Error(field.label+" is too long.");
  if(field.kind==="url")return checkedURL(v,field.label);
  if(field.kind==="date")return checkedDate(v,field.label);
  if(field.kind==="select"&&!field.options.some(([id])=>id===v))throw Error("Choose a valid "+field.label.toLowerCase()+".");
  return v;
}
function readFields(fields,data){return Object.fromEntries(fields.map(f=>[f.id,read(f,data[f.id])]));}
function buildSchema(type,data,entries=[]){
  if(!Object.hasOwn(types,type))throw Error("Choose a schema type.");
  const v=readFields(types[type].fields,data);
  const out={"@context":"https://schema.org","@type":type};
  const put=(key,value)=>{if(value!==""&&value!==undefined)out[key]=value;};
  function common(){for(const key of ["name","url","description","image"])put(key,v[key]);}
  function profiles(){if(v.sameAs){const items=v.sameAs.split(/\r?\n/).map(clean).filter(Boolean);if(items.length>10)throw Error("Use at most ten profile URLs.");out.sameAs=[...new Set(items.map((x,i)=>checkedURL(x,"Profile URL "+(i+1))))];}}
  if(type==="LocalBusiness"){
    out["@type"]=v.subtype;common();put("logo",v.logo);put("telephone",v.telephone);
    if(!/^[A-Za-z]{2}$/.test(v.country))throw Error("Enter a two-letter country code, such as IN.");
    out.address={"@type":"PostalAddress",streetAddress:v.street,addressLocality:v.city,addressCountry:v.country.toUpperCase()};
    if(v.region)out.address.addressRegion=v.region;if(v.postal)out.address.postalCode=v.postal;
  }else if(type==="Organization"){common();put("logo",v.logo);put("telephone",v.telephone);profiles();}
  else if(type==="Product"){
    common();if(v.brand)out.brand={"@type":"Brand",name:v.brand};put("sku",v.sku);
    if(!/^\d{1,12}(?:\.\d{1,4})?$/.test(v.price)||!Number.isFinite(Number(v.price)))throw Error("Enter a non-negative price using numbers and a decimal point only.");
    out.offers={"@type":"Offer",url:v.url,price:v.price,priceCurrency:v.currency,availability:"https://schema.org/"+v.availability};
  }else if(type==="FAQPage"||type==="BreadcrumbList"){
    const key=types[type].repeat;
    if(entries.length<minimum[key]||entries.length>MAX_ENTRIES)throw Error("Add "+minimum[key]+" to "+MAX_ENTRIES+" entries.");
    const values=entries.map((e,i)=>{try{return readFields(repeatFields[key],e);}catch(err){throw Error("Entry "+(i+1)+": "+err.message);}});
    if(type==="FAQPage"){put("url",v.url);out.mainEntity=values.map(x=>({"@type":"Question",name:x.question,acceptedAnswer:{"@type":"Answer",text:x.answer}}));}
    else {out.itemListElement=values.map((x,i)=>({"@type":"ListItem",position:i+1,name:x.name,item:x.url}));}
  }else if(type==="Article"){
    out["@type"]=v.subtype;put("headline",v.name);put("url",v.url);out.mainEntityOfPage={"@type":"WebPage","@id":v.url};put("description",v.description);put("image",v.image);
    out.author={"@type":v.authorType,name:v.author};if(v.authorUrl)out.author.url=v.authorUrl;put("datePublished",v.published);
    if(v.modified&&v.modified<v.published)throw Error("Date modified cannot be before date published.");put("dateModified",v.modified);
    if(v.publisherLogo&&!v.publisher)throw Error("Enter the publisher name if you provide a publisher logo.");
    if(v.publisher){out.publisher={"@type":"Organization",name:v.publisher};if(v.publisherLogo)out.publisher.logo={"@type":"ImageObject",url:v.publisherLogo};}
  }else if(type==="Service"){
    common();put("serviceType",v.serviceType);put("areaServed",v.area);out.provider={"@type":"Organization",name:v.provider};if(v.providerUrl)out.provider.url=v.providerUrl;
  }else if(type==="Person"){
    common();put("jobTitle",v.jobTitle);if(v.worksFor)out.worksFor={"@type":"Organization",name:v.worksFor};profiles();
  }
  return out;
}
function serialize(data){
  return JSON.stringify(data,null,2).replace(/[<>&\u2028\u2029]/g,c=>({ "<":"\\u003c",">":"\\u003e","&":"\\u0026","\u2028":"\\u2028","\u2029":"\\u2029"}[c]));
}
function asHTML(json){return '<script type="application/ld+json">\n'+json+'\n</script>';}
if(typeof document!=="undefined")document.addEventListener("DOMContentLoaded",()=>{
  const $=id=>document.getElementById(id);
  let type="LocalBusiness",format="html",json="",serial=0;
  const mainFields=new Map(),entries=[];
  const make=(tag,cls)=>{const e=document.createElement(tag);if(cls)e.className=cls;return e;};
  function status(message,kind=""){$("validation-status").textContent=message;$("validation-status").className="notice"+(kind?" "+kind:"");}
  function invalidate(){
    json="";$("output").value="";$("copy").disabled=$("download").disabled=true;
    $("form-error").hidden=true;$("feedback").textContent="";
    status("Review your details and generate your schema.");
  }
  function makeField(f,id,values={}){
    const container=make("div","field"+(f.full||f.kind==="textarea"?" full":""));
    const label=make("label");label.htmlFor=id;label.textContent=f.label+(f.required?" *":"");
    let control;
    if(f.kind==="select"){
      control=make("select");const blank=make("option");blank.value="";blank.textContent="Choose "+f.label.toLowerCase();blank.disabled=true;blank.selected=true;control.append(blank);for(const [value,text] of f.options){const option=make("option");option.value=value;option.textContent=text;control.append(option);}
    }else if(f.kind==="textarea"){control=make("textarea");control.rows=3;}
    else {control=make("input");control.type=f.kind;control.autocomplete="off";}
    control.id=id;control.required=f.required;control.maxLength=f.kind==="textarea"?4000:2048;
    if(f.placeholder)control.placeholder=f.placeholder;if(f.inputmode)control.inputMode=f.inputmode;
    if(Object.hasOwn(values,f.id))control.value=values[f.id];
    container.append(label,control);
    if(f.help){const help=make("p","hint");help.id=id+"-help";help.textContent=f.help;control.setAttribute("aria-describedby",help.id);container.append(help);}
    return {container,control};
  }
  function updateEntryButtons(){
    const key=types[type].repeat;if(!key)return;
    entries.forEach((entry,i)=>{entry.title.textContent=(key==="faq"?"Question ":"Item ")+(i+1);entry.remove.disabled=entries.length<=minimum[key];entry.remove.setAttribute("aria-label","Remove "+(key==="faq"?"question ":"item ")+(i+1));});
    $("add-entry").disabled=entries.length>=MAX_ENTRIES;
  }
  function addEntry(values={}){
    const key=types[type].repeat;if(!key||entries.length>=MAX_ENTRIES)return;
    const wrapper=make("div","entry"),top=make("div","entry-top"),title=make("h3"),remove=make("button","secondary-button remove");remove.type="button";remove.textContent="Remove";
    top.append(title,remove);wrapper.append(top);
    const fields=new Map(),id=++serial;
    for(const f of repeatFields[key]){const {container,control}=makeField(f,"entry-"+id+"-"+f.id,values);wrapper.append(container);fields.set(f.id,control);}
    const entry={wrapper,title,remove,fields};entries.push(entry);$("entry-list").append(wrapper);
    remove.addEventListener("click",()=>{if(entries.length<=minimum[key])return;entries.splice(entries.indexOf(entry),1);wrapper.remove();updateEntryButtons();invalidate();});
    updateEntryButtons();
  }
  function render(sample=false){
    type=$("schema-type").value;const cfg=types[type];$("type-help").textContent=cfg.help;
    $("fields").replaceChildren();mainFields.clear();entries.length=0;$("repeating").replaceChildren();$("repeating").hidden=!cfg.repeat;
    for(const f of cfg.fields){const {container,control}=makeField(f,"field-"+f.id,sample?cfg.sample:{});$("fields").append(container);mainFields.set(f.id,control);}
    if(cfg.repeat){
      const list=make("div");list.id="entry-list";const add=make("button","secondary-button");add.type="button";add.id="add-entry";add.textContent=cfg.repeat==="faq"?"+ Add question":"+ Add breadcrumb item";$("repeating").append(list,add);
      const seeds=sample?cfg.sampleEntries:Array.from({length:minimum[cfg.repeat]},()=>({}));for(const e of seeds)addEntry(e);
      add.addEventListener("click",()=>{addEntry();invalidate();entries.at(-1)?.fields.values().next().value?.focus();});
    }
    invalidate();if(sample)generate(true);
  }
  function values(map){return Object.fromEntries([...map].map(([key,control])=>[key,control.value]));}
  function showOutput(){
    $("output").value=json?(format==="html"?asHTML(json):json):"";
    $("html-mode").setAttribute("aria-pressed",String(format==="html"));$("json-mode").setAttribute("aria-pressed",String(format==="json"));$("feedback").textContent="";
  }
  function generate(example=false){
    invalidate();
    try{
      json=serialize(buildSchema(type,values(mainFields),entries.map(e=>values(e.fields))));
      showOutput();$("copy").disabled=$("download").disabled=false;
      status(example?"Example generated. Replace all example details with your real public information before publishing.":"Schema generated. Basic format and required form fields checked; validate the code before publishing.","success");
    }catch(err){$("form-error").textContent=err.message;$("form-error").hidden=false;status("Complete the required fields or correct the issue shown in the form.","warn");}
  }
  $("schema-type").addEventListener("change",()=>render());$("example").addEventListener("click",()=>render(true));$("reset").addEventListener("click",()=>render());
  $("schema-form").addEventListener("input",invalidate);$("schema-form").addEventListener("change",invalidate);
  $("schema-form").addEventListener("submit",e=>{e.preventDefault();generate();});
  $("html-mode").addEventListener("click",()=>{format="html";showOutput();});$("json-mode").addEventListener("click",()=>{format="json";showOutput();});
  $("copy").addEventListener("click",async()=>{if(!json)return;try{await navigator.clipboard.writeText($("output").value);$("feedback").textContent="Code copied.";}catch{$("output").focus();$("output").select();$("feedback").textContent="Code selected. Press Ctrl+C or Command+C."; }});
  $("download").addEventListener("click",()=>{if(!json)return;const blob=new Blob([$("output").value+"\n"],{type:format==="html"?"text/plain;charset=utf-8":"application/ld+json;charset=utf-8"});const path=URL.createObjectURL(blob);const a=make("a");a.href=path;a.download=format==="html"?"seyas-schema-snippet.txt":"seyas-schema.json";document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(path),1000);$("feedback").textContent="Download started.";});
  render();
});