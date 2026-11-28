export function maakKaart(container, svgTekst) {
  container.innerHTML = svgTekst;
  const svg = container.querySelector("svg");
  svg.style.cssText = "width:100%;height:100%;display:block";
  svg.setAttribute("preserveAspectRatio","xMidYMid meet");
  let down=null;
  svg.addEventListener("pointerdown",e=>{down=[e.clientX,e.clientY,performance.now()]});
  svg.addEventListener("pointerup",e=>{ if(down&&Math.hypot(e.clientX-down[0],e.clientY-down[1])<10&&performance.now()-down[2]<350) svg.dispatchEvent(new CustomEvent("kaart-tik",{detail:{items:[],clientX:e.clientX,clientY:e.clientY}})); down=null;});
  return { svg, markeer(id,s){ svg.querySelectorAll(`[data-item="${id}"]`).forEach(e=>e.classList.add("is-"+s)); },
    wisMarkering(){ svg.querySelectorAll('[class*="is-"]').forEach(e=>[...e.classList].filter(c=>c.startsWith("is-")).forEach(c=>e.classList.remove(c))); },
    toon(){}, toonRaakvlakken(a){ svg.classList.toggle("toon-raak",a); svg.style.outline=a?"1px solid red":""; }, vernietig(){ container.innerHTML=""; } };
}
