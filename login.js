import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getAuth, GoogleAuthProvider, signInWithPopup, onAuthStateChanged }
  from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { getFirestore, doc, getDoc } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { firebaseConfig, ADMIN_EMAIL } from "./firebase-config.js";

const app = initializeApp(firebaseConfig), auth = getAuth(app), db = getFirestore(app);
const $ = id => document.getElementById(id);

$("gLogin").onclick = async () => {
  $("gLogin").disabled = true; $("gErr").textContent = "";
  try { await signInWithPopup(auth, new GoogleAuthProvider()); }
  catch (e) {
    $("gLogin").disabled = false;
    if (!["auth/popup-closed-by-user", "auth/cancelled-popup-request"].includes(e.code))
      $("gErr").textContent = e.code === "auth/popup-blocked" ? "Pop-up diblokir browser. Izinkan pop-up lalu coba lagi." : "Gagal masuk: " + e.code;
  }
};

onAuthStateChanged(auth, async u => {
  if (!u) { $("gStep1").hidden = false; $("gStep2").hidden = true; $("gLogin").disabled = false; return; }
  const mail = u.email.toLowerCase();
  let peran = mail === ADMIN_EMAIL.toLowerCase() ? "Admin" : "Pelihat";
  if (peran === "Pelihat") { try { if ((await getDoc(doc(db, "editors", mail))).exists()) peran = "Editor"; } catch {} }
  $("gHello").textContent = `Halo, ${(u.displayName || u.email).split(" ")[0]}!`;
  $("gRole").textContent = peran === "Pelihat"
    ? "Anda masuk sebagai Pelihat. Anda dapat melihat saldo, rekap, dan riwayat kas."
    : `Anda masuk sebagai ${peran}. Anda dapat mencatat dan mengubah transaksi.`;
  $("gStep1").hidden = true; $("gStep2").hidden = false;
  setTimeout(() => location.replace("dashboard.html"), 2200);
});
