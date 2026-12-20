const liveExpr = document.getElementById("liveExpr");
const livePreview = document.getElementById("livePreview");
const mainScreen = document.getElementById("mainScreen");
const drawer = document.getElementById("drawer");
const logList = document.getElementById("logList");
const copyBtn = document.getElementById("copyBtn");

let expr = "";
let doneTurn = false;
const logs = [];

function formatSym(str){
    return str.replace(/\*/g, "*").replace(/\//g, "/").replace(/-/g, "-");
}
function evalSafe(input){
    const normalized = input.replace(/(\d+(?:\.\d+)?)%/g, "($1/100)");
    if(!/^[0-9+\-*/().\s]+$/.test(normalized)){
        throw new Error("Bad input");
    }
    const parts = normalized.match(/(\d+(?:\.\d+)?|[+\-*/()])/g);
    if(!parts) throw new Error("Empty");
    let pos = 0;

    function addSub(){
        let acc = mulDiv();
        while(pos < parts.length && (parts[pos]==="+"||parts[pos]==="-")){
            const op = parts[pos++];
            const rhs = mulDiv();
            acc = op === "+" ? acc+rhs : acc-rhs; 
        }
        return acc;
    }
    function mulDiv(){
        let acc = unary();
        while(pos<parts.length && (parts[pos] === "*"|| parts[pos]==="/")){
            const op = parts[pos++];
            const rhs = unary();
            if(op === "/" && rhs === 0) throw new Error("Zero div");
            acc = op === "*" ? acc * rhs : acc / rhs;
        }
        return acc;
    }
    function unary(){
        if(parts[pos] === "+"){pos++; return unary();}
        if(parts[pos] === "-"){pos++; return -unary();}
        if(parts[pos] === "("){
            pos++;
            const val = addSub();
            if(parts[pos] !== ")") throw new Error("paren");
            pos++;
            return val;
        }
        if (parts[pos] && /^\d+(?:\.\d+)?$/.test(parts[pos])){
            return Number(parts[pos++]);
        }
        throw new Error("Syntax");
    }
    const total = addSub();
    if (pos !== parts.length || !Number.isFinite(total)){
        throw new Error("Invalid");
    }
    return Math.round((total + Number.EPSILON) * 1e10)/1e10;
}
function refreshUI(){
    liveExpr.textContent = formatSym(expr);
    mainScreen.value = expr ? formatSym(expr) : "0";
    if(/[+\-*/%]/.test(expr) && !/[+\-*/(]$/.test(expr)){
        try{
            const previewVal = evalSafe(expr);
            livePreview.textContent = `= ${previewVal}`;
        } catch {
            livePreview.textContent = "";
        }
    } else{
        livePreview.textContent = "";
    }
}
function flipSign(){
    if(!expr) return;
    const match = expr.match(/(-?\d+(?:\.\d+)?)$/);
    if(!match) return;
    const numStr = match[1];
    const start = match.index;
    const flipped = numStr.startsWith("-") ? numStr.slice(1) : `-${numStr}`;
    expr = expr.slice(0, start)+(flipped.startsWith("-") && start > 0 && !/[+\-*/(]/.test(expr[start - 1]) ? `+${flipped}` : flipped);
    refreshUI();
}

function pushLog(line) {
    logs.unshift(line);
    if (logs.length > 12) {
        logs.pop();
    }
    logList.innerHTML = "";

    logs.forEach((item) => {
        const li = document.createElement("li");

        li.textContent = item;

        li.addEventListener("click", () => {
            const result = item.split(" = ").pop();

            expr = result;
            doneTurn = true;
            refreshUI();
        });

        logList.appendChild(li);
    });
}

function solve(){
    if(!expr) return;
    try{
        const ans = evalSafe(expr);
        pushLog(`${expr} = ${ans}`);
        mainScreen.value = String(ans);
        livePreview.textContent = "";
        doneTurn = true;
    }catch(error){
        livePreview.textContent = "Invalid expression";
    }
    
}

document.querySelector(".pad").addEventListener("click", (e) =>{
    const button = e.target.closest("button");
    if(!button) return;
    const{val, cmd} = button.dataset;

    if(cmd === "clear"){
        expr = "";
        doneTurn = false;
        refreshUI();
    } else if(cmd === "del"){
        expr = expr.slice(0, -1);
        refreshUI();
    }else if(cmd === "sign"){
        flipSign();
    }else if(cmd === "solve"){
        solve();
    }else if(val){
        if(doneTurn && /[\d.]/.test(val)) expr = "";
        doneTurn = false;
        expr += val;
        refreshUI();
    }
});

document.getElementById("historyBtn").addEventListener("click", () =>{
    drawer.classList.toggle("closed");
});

document.getElementById("wipelog").addEventListener("click", () =>{
    logs.length = 0;
    logList.innerHTML = "";
});

copyBtn.addEventListener("click", () =>{
    navigator.clipboard?.writeText(mainScreen.value);
    copyBtn.textContent = "copied";
    setTimeout(() => { copyBtn.textContent = "copy";},1000);
});

document.addEventListener("keydown", (e) => {
    if(/^[0-9+\-*/.%]$/.test(e.key)){
        if(doneTurn && /[\d.]/.test(e.key)) expr = "";
        doneTurn = false;
        expr += e.key;
        refreshUI();
    } else if (e.key === "Enter" || e.key === "="){
        e.preventDefault();
        solve();
    }else if(e.key === "Backspace"){
        expr = expr.slice(0, -1);
        refreshUI();
    }else if(e.key === "Escape"){
        expr = "";
        doneTurn = false;
        refreshUI();
    }
});

refreshUI();