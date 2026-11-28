// NEP geluid (taak 4 maakt het echte): schrijft alleen op in window.__log
const l = (n) => (...a) => (window.__log = window.__log || []).push(["geluid." + n, ...a]);
export const ontgrendel = l("ontgrendel"), plop = l("plop"), ding = l("ding"), fout = l("fout"), mijlpaal = l("mijlpaal"), jingle = l("jingle"), tik = l("tik"), ster = l("ster");
export const zetAan = () => {}, isAan = () => true;
