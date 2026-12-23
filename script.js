const ENDPOINT = "https://api.web3forms.com/submit";
const esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
async function loadProjects(){
 const grid=document.getElementById("project-grid");
 try{
  const r=await fetch("data.json",{cache:"no-store"}); if(!r.ok) throw new Error("data.json inaccessible");
  const d=await r.json();
  grid.innerHTML=(d.projects||[]).map(p=>`<article class="project"><b>${esc(p.symbol||"IT")}</b><h3>${esc(p.title)}</h3><p>${esc(p.description)}</p><small>${(p.technologies||[]).map(esc).join(" · ")}</small><p><a href="${/^https?:\/\//i.test(p.link||"")?esc(p.link):"#"}" target="_blank" rel="noopener">Voir la réalisation ↗</a></p></article>`).join("") || "Les réalisations seront ajoutées prochainement.";
 }catch(e){grid.textContent="Impossible de charger les réalisations pour le moment.";console.error(e);}
}
function bindForm(id,feedbackId,message){
 const form=document.getElementById(id), feedback=document.getElementById(feedbackId);
 form.addEventListener("submit",async e=>{
  e.preventDefault(); const btn=form.querySelector('button[type="submit"]'); btn.disabled=true; feedback.textContent="Envoi en cours…";
  try{
   const r=await fetch(ENDPOINT,{method:"POST",body:new FormData(form),headers:{Accept:"application/json"}});
   const result=await r.json(); if(!r.ok||!result.success) throw new Error(result.message||"Erreur d'envoi");
   feedback.textContent=message; form.reset();
  }catch(err){feedback.textContent="L'envoi a échoué. Contactez directement c.boubacar@devops.com.";console.error(err);}
  finally{btn.disabled=false;}
 });
}
document.addEventListener("DOMContentLoaded",()=>{
 document.getElementById("year").textContent=new Date().getFullYear();
 const toggle=document.getElementById("menu-toggle"), nav=document.getElementById("nav");
 toggle.addEventListener("click",()=>nav.classList.toggle("open"));
 nav.querySelectorAll("a").forEach(a=>a.addEventListener("click",()=>nav.classList.remove("open")));
 const date=document.getElementById("preferred-date"), now=new Date();
 date.min=new Date(now-now.getTimezoneOffset()*60000).toISOString().slice(0,10);
 bindForm("quote-form","quote-feedback","Merci. Votre demande de devis a bien été transmise. Je reviendrai vers vous après étude.");
 bindForm("booking-form","booking-feedback","Merci. Votre demande de rendez-vous a été transmise. Le créneau sera confirmé après vérification des disponibilités.");
 loadProjects();
});
