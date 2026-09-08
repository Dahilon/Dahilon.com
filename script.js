const menuButton = document.querySelector(".menu-button");
const mobileMenu = document.querySelector(".mobile-menu");
const menuLinks = mobileMenu.querySelectorAll("a");
const themeToggle = document.querySelector("[data-theme-toggle]");
const themeLabel = document.querySelector("[data-theme-label]");

function setTheme(theme) {
  document.documentElement.dataset.theme = theme;
  const isDark = theme === "dark";
  themeToggle.setAttribute("aria-pressed", String(isDark));
  themeLabel.textContent = isDark ? "Light mode" : "Dark mode";

  try {
    localStorage.setItem("theme", theme);
  } catch (error) {
    // The theme still works when browser storage is unavailable.
  }
}

let savedTheme = null;

try {
  savedTheme = localStorage.getItem("theme");
} catch (error) {
  // Use light mode when browser storage is unavailable.
}

setTheme(savedTheme === "light" ? "light" : "dark");

themeToggle.addEventListener("click", () => {
  const nextTheme = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
  setTheme(nextTheme);
});

function closeMenu() {
  menuButton.setAttribute("aria-expanded", "false");
  mobileMenu.classList.remove("is-open");
}

menuButton.addEventListener("click", () => {
  const isOpen = menuButton.getAttribute("aria-expanded") === "true";
  menuButton.setAttribute("aria-expanded", String(!isOpen));
  mobileMenu.classList.toggle("is-open", !isOpen);
});

menuLinks.forEach((link) => link.addEventListener("click", closeMenu));

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    closeMenu();
  }
});

const revealItems = document.querySelectorAll(".reveal");

if ("IntersectionObserver" in window) {
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.12 },
  );

  revealItems.forEach((item) => observer.observe(item));
} else {
  revealItems.forEach((item) => item.classList.add("is-visible"));
}

document.querySelector("#year").textContent = new Date().getFullYear();

const voicePlayer = document.querySelector("[data-voice-player]");

if (voicePlayer) {
  const toggleButton = voicePlayer.querySelector("[data-voice-toggle]");
  const actionLabel = voicePlayer.querySelector("[data-voice-action]");
  const statusLabel = voicePlayer.querySelector("[data-voice-status]");
  const speedControl = voicePlayer.querySelector("[data-voice-speed]");
  const restartButton = voicePlayer.querySelector("[data-voice-restart]");
  const articleParts = Array.from(
    document.querySelectorAll(
      ".article-body > p, .article-body > h2, .article-body > blockquote",
    ),
  )
    .map((element) => element.textContent.trim())
    .filter(Boolean);

  if ("speechSynthesis" in window && "SpeechSynthesisUtterance" in window) {
    const synth = window.speechSynthesis;
    let currentPart = 0;
    let currentUtterance = null;
    let playerState = "idle";

    function rateLabel() {
      return `${Number(speedControl.value)}×`;
    }

    function renderPlayer() {
      voicePlayer.classList.toggle("is-playing", playerState === "playing");
      voicePlayer.classList.toggle("is-paused", playerState === "paused");

      if (playerState === "playing") {
        actionLabel.textContent = "Pause";
        statusLabel.textContent = `Reading ${currentPart + 1} of ${articleParts.length} · ${rateLabel()}`;
      } else if (playerState === "paused") {
        actionLabel.textContent = "Resume";
        statusLabel.textContent = `Paused · ${rateLabel()}`;
      } else if (playerState === "finished") {
        actionLabel.textContent = "Play again";
        statusLabel.textContent = "Finished";
      } else if (playerState === "error") {
        actionLabel.textContent = "Try again";
        statusLabel.textContent = "Voice playback was interrupted";
      } else {
        actionLabel.textContent = "Listen to article";
        statusLabel.textContent = "Uses your device’s voice";
      }
    }

    function speakCurrentPart() {
      if (currentPart >= articleParts.length) {
        currentUtterance = null;
        playerState = "finished";
        renderPlayer();
        return;
      }

      const utterance = new SpeechSynthesisUtterance(articleParts[currentPart]);
      currentUtterance = utterance;
      utterance.rate = Number(speedControl.value);
      utterance.pitch = 1;

      utterance.addEventListener("end", () => {
        if (playerState !== "playing" || currentUtterance !== utterance) {
          return;
        }

        currentPart += 1;
        speakCurrentPart();
      });

      utterance.addEventListener("error", (event) => {
        if (event.error === "canceled" || event.error === "interrupted") {
          return;
        }

        playerState = "error";
        renderPlayer();
      });

      playerState = "playing";
      renderPlayer();
      synth.speak(utterance);
    }

    function cancelCurrent() {
      currentUtterance = null;
      synth.cancel();
    }

    toggleButton.addEventListener("click", () => {
      if (playerState === "playing") {
        synth.pause();
        playerState = "paused";
        renderPlayer();
        return;
      }

      if (playerState === "paused") {
        if (synth.paused) {
          synth.resume();
          playerState = "playing";
          renderPlayer();
        } else {
          speakCurrentPart();
        }
        return;
      }

      if (playerState === "finished" || playerState === "error") {
        currentPart = 0;
      }

      speakCurrentPart();
    });

    restartButton.addEventListener("click", () => {
      cancelCurrent();
      currentPart = 0;
      playerState = "playing";
      window.setTimeout(speakCurrentPart, 60);
    });

    speedControl.addEventListener("change", () => {
      if (playerState === "playing") {
        cancelCurrent();
        playerState = "playing";
        window.setTimeout(speakCurrentPart, 60);
      } else if (playerState === "paused") {
        cancelCurrent();
        renderPlayer();
      } else {
        renderPlayer();
      }
    });

    window.addEventListener("pagehide", cancelCurrent);
    renderPlayer();
  } else {
    voicePlayer.classList.add("is-unsupported");
    toggleButton.disabled = true;
    restartButton.disabled = true;
    speedControl.disabled = true;
    statusLabel.textContent = "Voice playback is not supported in this browser";
  }
}
