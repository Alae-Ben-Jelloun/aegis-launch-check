// AEGIS landing page behaviour. No dependencies, no tracking.

// Replace with the inbox that receives check requests.
const CONTACT_EMAIL = "aegis.launchcheck@gmail.com";
// Calls are not booked from this page: the booking link is sent privately by email, only when a call is needed.

/* Contact links follow CONTACT_EMAIL */
document.querySelectorAll("[data-contact-link]").forEach((a) => {
  a.href = a.href.replace(/^mailto:[^?]*/, `mailto:${CONTACT_EMAIL}`);
});

const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/* Header border once the page scrolls */
const header = document.querySelector(".site-header");
const onScroll = () => header.classList.toggle("scrolled", window.scrollY > 8);
onScroll();
window.addEventListener("scroll", onScroll, { passive: true });

/* Hero video: autoplay muted unless reduced motion; always pausable */
const heroVideo = document.getElementById("hero-video");
const heroToggle = document.querySelector('.video-toggle[data-target="hero-video"]');
function syncToggle() {
  const paused = heroVideo.paused;
  heroToggle.textContent = paused ? "Play" : "Pause";
  heroToggle.setAttribute("aria-pressed", String(paused));
}
heroToggle.addEventListener("click", () => {
  if (heroVideo.paused) heroVideo.play(); else heroVideo.pause();
});
heroVideo.addEventListener("play", syncToggle);
heroVideo.addEventListener("pause", syncToggle);
if (!reduceMotion) {
  heroVideo.play().catch(() => {});
}
syncToggle();

/* Finding loops: play only while visible; with reduced motion, play on click */
const loops = document.querySelectorAll("video[data-autoplay]");
if (reduceMotion) {
  loops.forEach((v) => {
    v.setAttribute("controls", "");
  });
} else if ("IntersectionObserver" in window) {
  const io = new IntersectionObserver((entries) => {
    entries.forEach(({ target, isIntersecting }) => {
      if (isIntersecting) target.play().catch(() => {});
      else target.pause();
    });
  }, { threshold: 0.35 });
  loops.forEach((v) => io.observe(v));
}

/* Copy buttons on code blocks */
document.querySelectorAll(".code .copy").forEach((btn) => {
  btn.addEventListener("click", async () => {
    const text = btn.parentElement.querySelector("code").innerText;
    try {
      await navigator.clipboard.writeText(text);
      btn.textContent = "Copied";
    } catch {
      btn.textContent = "Select and copy";
    }
    setTimeout(() => (btn.textContent = "Copy"), 1800);
  });
});

/* Leak Test tally */
const leakForm = document.getElementById("leak-form");
const verdict = document.getElementById("leak-verdict");
const counts = {
  leaked: leakForm.querySelector('[data-count="leaked"]'),
  unsure: leakForm.querySelector('[data-count="unsure"]'),
  clean: leakForm.querySelector('[data-count="clean"]'),
};
const TOTAL = 7;

function updateLeakTest() {
  const tally = { leaked: 0, unsure: 0, clean: 0 };
  leakForm.querySelectorAll(".check").forEach((check) => {
    const picked = check.querySelector("input:checked");
    check.classList.toggle("is-leaked", picked?.value === "leaked");
    check.classList.toggle("is-clean", picked?.value === "clean");
    if (picked) tally[picked.value]++;
  });
  Object.keys(tally).forEach((k) => (counts[k].textContent = tally[k]));

  const answered = tally.leaked + tally.unsure + tally.clean;
  let msg;
  if (answered === 0) {
    msg = "Mark each check to see your result.";
  } else if (tally.leaked > 0) {
    msg = `${tally.leaked} ${tally.leaked === 1 ? "check" : "checks"} came back with something to fix. Start there: the fix is under each check. Rotate any exposed key first. If you want a second pair of eyes before launch, a free founding check is open.`;
  } else if (answered < TOTAL) {
    msg = `${answered} of ${TOTAL} done, nothing leaked so far. Keep going.`;
  } else if (tally.unsure > 0) {
    msg = `No leaks found, and ${tally.unsure} you weren't sure about. That's normal: some of these are hard to judge from the outside. A founding check covers all seven with two accounts and evidence.`;
  } else {
    msg = "Seven clean. That covers the most common defaults, not everything a two-account check can find, like data leaking between users through endpoints you don't use every day.";
  }
  verdict.textContent = msg;
}
leakForm.addEventListener("change", updateLeakTest);
document.getElementById("leak-reset").addEventListener("click", () => {
  leakForm.reset();
  updateLeakTest();
});
leakForm.addEventListener("submit", (e) => e.preventDefault());

/* Booking form: validate, then compose an email (no backend) */
const bookForm = document.getElementById("book-form");
const formError = document.getElementById("form-error");
const formDone = document.getElementById("form-done");

bookForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const fields = [...bookForm.querySelectorAll("[required]")];
  const invalid = fields.filter((f) => !f.checkValidity());
  fields.forEach((f) => f.setAttribute("aria-invalid", String(invalid.includes(f))));

  if (invalid.length) {
    const first = invalid[0];
    const messages = {
      email: "Add an email address so the scope can reach you.",
      url: "Add your app's full URL, starting with https://",
      owner: "Confirm that you own the app or are authorized to have it tested.",
    };
    formError.textContent = messages[first.name] || "Check the highlighted fields.";
    formError.hidden = false;
    formDone.hidden = true;
    first.focus();
    return;
  }

  formError.hidden = true;
  const data = new FormData(bookForm);
  const body = [
    `Email: ${data.get("email")}`,
    `App: ${data.get("url")}`,
    `Built with: ${data.get("stack")}`,
    `Backend: ${data.get("db")}`,
    `Worried about: ${data.get("note") || "-"}`,
    "",
    "I own this app or I'm authorized to have it tested.",
  ].join("\n");
  const subject = `Founding launch check: ${data.get("url")}`;
  window.location.href = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;

  formDone.textContent = "Your email app opened with the request filled in. Send it, and the scope to sign comes back to you.";
  formDone.hidden = false;
});
