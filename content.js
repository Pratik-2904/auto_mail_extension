console.log("Email Writer Extension - Content Script Loaded");

function getEmailContent() {
  const selectors = [
    ".h7",
    ".a3s.aiL",
    ".gmail_quote",
    "[role='presentation']",
  ];

  for (const selector of selectors) {
    const content = document.querySelector(selector);
    if (content) {
      return content.innerText.trim();
    }
  }
  return "";
}

function createAIButton() {
  const button = document.createElement("div");
  button.className = "T-I J-J5-Ji aoO v7 T-I-atl L3";
  button.style.marginRight = "8px";
  button.innerHTML = "AI Reply";
  button.style.borderRadius = "12px"; // or any value like 12px, 50% (circle)
  button.style.backgroundColor = "#0b57d0"; // darker color similar to Gmail's dark buttons

  // Add hover and active (click) color effects
  button.addEventListener("mouseenter", () => {
    button.style.backgroundColor = "#1b61d1";
  });
  button.addEventListener("mouseleave", () => {
    button.style.backgroundColor = "#0b57d0";
  });
  button.addEventListener("mousedown", () => {
    button.style.backgroundColor = "#1b61d1";
  });
  button.addEventListener("mouseup", () => {
    button.style.backgroundColor = "#0b57d0";
  });

  // button.style.color = "#ffffff"; // ensure text is readable
  button.setAttribute("role", "button");
  button.setAttribute("data-tooltip", "Generate AI Reply");

  return button;
}

function findComposeToolBar() {
  const selectors = [".btC", ".aDh", '[role="toolbar"]', ".gU.Up"];

  for (const selector of selectors) {
    const toolBar = document.querySelector(selector);
    if (toolBar) {
      return toolBar;
    }
  }
  return null;
}

function injectButton() {
  const existingButton = document.querySelector(".ai-reply-button");
  if (existingButton) {
    existingButton.remove();
  }
  const toolBar = findComposeToolBar();

  if (!toolBar) {
    console.log("ToolBar not found");
    return;
  }
  console.log("ToolBar found, create a AI Button");

  const button = createAIButton();
  button.classList.add("ai-reply-button");

  button.addEventListener("click", async () => {
    try {
      button.innerHTML = "Generating...";
      button.disabled = true;

      const emailContent = getEmailContent();

      const response = await fetch("http://localhost:8080/api/email/generate", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          emailContent: emailContent,
          tone: "Professional",
        }),
      });

      if (!response.ok) {
        throw new Error("API Request Failed");
      }

      const generatedReply = await response.text();
      const composeBox = document.querySelector(
        '[role="textbox"][g_editable="true"]'
      );

      if (composeBox) {
        composeBox.focus();
        document.execCommand("insertText", false, generatedReply);
      } else {
        console.error("ComposeBox was not found");
      }
    } catch (error) {
      console.error(error);
      alert("Failed to generate reply");
    } finally {
      button.innerHTML = "AI Reply";
      button.disabled = false;
    }
  });

  toolBar.insertBefore(button, toolBar.firstChild);
}

const observer = new MutationObserver((mutations) => {
  for (const mutation of mutations) {
    const addedNodes = Array.from(mutation.addedNodes);
    const hasComposElements = addedNodes.some(
      (node) =>
        node.nodeType === Node.ELEMENT_NODE &&
        (node.matches('.aDh, .btC, [role="dialog"]') ||
          node.querySelector('.aDh, .btC, [role="dialog"]'))
    );

    if (hasComposElements) {
      console.log("Compose Window Detected");
      setTimeout(injectButton, 500);
    }
  }
});

observer.observe(document.body, {
  childList: true,
  subtree: true,
});
