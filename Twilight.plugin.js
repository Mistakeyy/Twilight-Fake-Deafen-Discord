/**
 * @name Twilight
 * @author Mistakeyy
 * @authorLink https://github.com/Mistakeyy
 * @Discord https://discord.gg/AJFeuHsMGx
 * @version 1.0.0
 * @description Twilight - Fake Deafen & Fake Camera
 * @source https://github.com/Mistakeyy/Twilight-Fake-Deafen-Discord/blob/main/Twilight.plugin.js
 */

module.exports = class Twilight {
    constructor() {
        this.menuId = "twMenu";
        this.btnId = "twBtn";
        this.states = { d: false, c: false };
        this.hk = { d: "KeyD", c: "KeyC", x: "KeyX" };
        this.visible = true;
        this.showNotify = true;
        this.originalSend = null;
        this.deafenData = null;
        this.deafenOffData = null;
        this.camOnData = null;
        this.camOffData = null;
        this.decoder = new TextDecoder();
        this.deafenRegex = /self_deafs.*true/;
        this.deafenOffRegex = /self_deafs.*false/;
        this.camOnRegex = /self_videos.*true/;
        this.camOffRegex = /self_videos.*false/;
    }

    start() {
        this.hookWebSocket();
        this.obs();
        this.evts();
    }

    stop() {
        this.restoreWebSocket();
        this.rm();
        document.removeEventListener("keydown", this.kd);
    }

    hookWebSocket() {
        const decoder = this.decoder;
        const self = this;
        if (!this.originalSend) this.originalSend = WebSocket.prototype.send;

        WebSocket.prototype.send = function(data) {
            let decoded = "";
            try {
                if (data instanceof ArrayBuffer || ArrayBuffer.isView(data)) {
                    decoded = decoder.decode(data instanceof ArrayBuffer ? data : data.buffer);
                } else if (typeof data === "string") {
                    decoded = data;
                }
            } catch (e) {}

            if (self.deafenRegex.test(decoded)) {
                self.deafenData = data;
                window.deafen = () => self.originalSend.call(this, self.deafenData);
            } else if (self.deafenOffRegex.test(decoded)) {
                self.deafenOffData = data;
                window.deafenOff = () => self.originalSend.call(this, self.deafenOffData);
            }

            if (self.camOnRegex.test(decoded)) {
                self.camOnData = data;
                window.fakeCamOn = () => self.originalSend.call(this, self.camOnData);
            } else if (self.camOffRegex.test(decoded)) {
                self.camOffData = data;
                window.fakeCamOff = () => self.originalSend.call(this, self.camOffData);
            }

            self.originalSend.apply(this, [data]);
        };
    }

    restoreWebSocket() {
        if (this.originalSend) WebSocket.prototype.send = this.originalSend;
    }

    notify(msg, color = "#fff") {
        if (!this.showNotify) return;
        let n = document.getElementById("tw-notify");
        if (n) n.remove();

        n = document.createElement("div");
        n.id = "tw-notify";
        Object.assign(n.style, {
            position: "fixed", top: "25px", left: "50%", transform: "translateX(-50%)",
            backgroundColor: "#0b0b0b", color: color, padding: "10px 20px", borderRadius: "8px",
            border: `1px solid ${color}`, fontSize: "13px", fontWeight: "bold", zIndex: 10001,
            boxShadow: "0 5px 20px rgba(0,0,0,0.6)", transition: "opacity 0.3s", pointerEvents: "none",
            letterSpacing: "1px", fontFamily: "sans-serif", textAlign: "center"
        });
        n.innerText = msg.toUpperCase();
        document.body.appendChild(n);
        setTimeout(() => { if (n) n.style.opacity = "0"; setTimeout(() => n.remove(), 300); }, 2200);
    }

    evts() {
        this.kd = (e) => {
            if (e.key === "Home") {
                this.visible = !this.visible;
                const b = document.getElementById(this.btnId);
                if (b) b.style.display = this.visible ? "flex" : "none";
            }

            if (e.altKey) {
                const code = e.code;
                if (code === this.hk.d) this.trig("d");
                if (code === this.hk.c) this.trig("c");
                if (code === this.hk.x) this.resetAll();
            }
        };
        document.addEventListener("keydown", this.kd);
        document.addEventListener("click", (e) => {
            const m = document.getElementById(this.menuId);
            const b = document.getElementById(this.btnId);
            if (m && !m.contains(e.target) && b && !b.contains(e.target)) m.remove();
        });
    }

    resetAll() {
        this.states = { d: false, c: false };
        this.deafenData = null;
        this.deafenOffData = null;
        this.camOnData = null;
        this.camOffData = null;
        this.upd();
        this.notify("TWILIGHT : ALL RESET", "#ff4444");
    }

    trig(type) {
        const labels = { d: "DEAFEN", c: "CAMERA" };

        if (type === "d") {
            if (this.states.d && window.deafenOff) window.deafenOff();
            else if (!this.states.d && window.deafen) window.deafen();
        }
        if (type === "c") {
            if (this.states.c && window.fakeCamOff) window.fakeCamOff();
            else if (!this.states.c && window.fakeCamOn) window.fakeCamOn();
        }

        this.states[type] = !this.states[type];
        this.upd();

        const status = this.states[type] ? "ON" : "OFF";
        const color = this.states[type] ? "#fff" : "#ff4444";
        this.notify(`TWILIGHT : ${labels[type]} ${status}`, color);
    }

    upd() {
        const m = document.getElementById(this.menuId);
        if (m) {
            const btns = m.querySelectorAll('.tw-action-btn');
            const types = ['d', 'c'];
            btns.forEach((btn, i) => {
                const act = this.states[types[i]];
                btn.innerText = act ? "ACTIVE" : "OFF";
                btn.style.backgroundColor = act ? "#fff" : "#111";
                btn.style.color = act ? "#000" : "#555";
                btn.style.borderColor = act ? "#fff" : "#333";
            });
            const nBtn = m.querySelector('.tw-notify-btn');
            if (nBtn) {
                nBtn.innerText = this.showNotify ? "ON" : "OFF";
                nBtn.style.color = this.showNotify ? "#fff" : "#555";
            }
        }
    }

    obs() {
        this.o = new MutationObserver(() => this.addB());
        this.o.observe(document.body, { childList: true, subtree: true });
        this.addB();
    }

    addB() {
        if (document.getElementById(this.btnId)) return;
        const target = document.querySelector('[aria-label="Voice"]') || document.querySelector('[aria-label="Mute"]');
        if (!target) return;
        const b = document.createElement("button");
        b.id = this.btnId;
        Object.assign(b.style, {
            width: "28px", height: "28px", marginLeft: "8px", backgroundColor: "#151515",
            border: "1px solid #333", borderRadius: "6px", cursor: "pointer",
            display: this.visible ? "flex" : "none", alignItems: "center", justifyContent: "center",
            color: "#fff", fontWeight: "bold", fontSize: "14px", transition: "all 0.2s"
        });
        b.innerText = "T";
        b.onclick = (e) => this.showM(e);
        target.parentNode.appendChild(b);
    }

    showM(e) {
        if (document.getElementById(this.menuId)) { document.getElementById(this.menuId).remove(); return; }
        const rect = document.getElementById(this.btnId).getBoundingClientRect();
        const m = document.createElement("div");
        m.id = this.menuId;
        Object.assign(m.style, {
            position: "absolute", backgroundColor: "#0b0b0b", border: "1px solid #222",
            borderRadius: "12px", padding: "20px", color: "#eee", zIndex: 10000,
            minWidth: "260px", boxShadow: "0 15px 40px #000", fontFamily: "sans-serif"
        });

        m.innerHTML = `<div style="text-align:center;margin-bottom:20px">
            <div style="font-size:20px;font-weight:900;letter-spacing:2px;color:#fff">TWILIGHT</div>
            <div style="height:1px;background:#222;margin-top:10px"></div>
        </div>`;

        const rows = [
            { l: "Fake Deafen", k: "d", display: "D" },
            { l: "Fake Camera", k: "c", display: "C" }
        ];

        rows.forEach(i => {
            const row = document.createElement("div");
            Object.assign(row.style, { display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "18px" });
            const info = document.createElement("div");
            info.innerHTML = `<div style="font-size:14px;font-weight:600">${i.l}</div>
            <div style="font-size:11px;color:#555;margin-top:3px"><span style="color:#ccc;font-weight:bold">Alt + ${i.display}</span></div>`;
            const btn = document.createElement("button");
            btn.className = "tw-action-btn";
            const act = this.states[i.k];
            Object.assign(btn.style, {
                width: "80px", height: "30px", borderRadius: "6px", cursor: "pointer",
                border: "1px solid " + (act ? "#fff" : "#333"), backgroundColor: act ? "#fff" : "#111",
                color: act ? "#000" : "#555", fontWeight: "bold", fontSize: "11px"
            });
            btn.innerText = act ? "ACTIVE" : "OFF";
            btn.onclick = () => this.trig(i.k);
            row.appendChild(info); row.appendChild(btn); m.appendChild(row);
        });

        const nRow = document.createElement("div");
        Object.assign(nRow.style, { display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "18px" });
        nRow.innerHTML = `<div style="font-size:14px;font-weight:600">Notifications</div>`;
        const nBtn = document.createElement("button");
        nBtn.className = "tw-notify-btn";
        Object.assign(nBtn.style, { background: "none", border: "none", color: this.showNotify ? "#fff" : "#555", cursor: "pointer", fontWeight: "bold", fontSize: "11px" });
        nBtn.innerText = this.showNotify ? "ON" : "OFF";
        nBtn.onclick = () => { this.showNotify = !this.showNotify; this.upd(); };
        nRow.appendChild(nBtn); m.appendChild(nRow);

        const rstContainer = document.createElement("div");
        rstContainer.style.marginTop = "15px";
        const rstHint = document.createElement("div");
        rstHint.innerHTML = `<span style="color:#ccc;font-weight:800">[ ALT + X ]</span> TO RESET`;
        Object.assign(rstHint.style, { textAlign: "center", fontSize: "10px", color: "#666", marginBottom: "8px" });
        const rst = document.createElement("button");
        rst.innerText = "RESET ALL DATA";
        Object.assign(rst.style, { width: "100%", padding: "10px", borderRadius: "6px", border: "1px solid #441111", backgroundColor: "#1a0a0a", color: "#ff4444", cursor: "pointer", fontSize: "10px", fontWeight: "bold" });
        rst.onclick = () => this.resetAll();
        rstContainer.appendChild(rstHint); rstContainer.appendChild(rst); m.appendChild(rstContainer);

        document.body.appendChild(m);
        m.style.left = `${rect.left}px`;
        m.style.top = `${rect.top - m.offsetHeight - 15}px`;
    }

    rm() {
        const b = document.getElementById(this.btnId); if (b) b.remove();
        const m = document.getElementById(this.menuId); if (m) m.remove();
        const n = document.getElementById("tw-notify"); if (n) n.remove();
        if (this.o) this.o.disconnect();
    }
};