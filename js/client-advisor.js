let recommendationCount = 0;
let feedbackShown = false;
// ======================================
// CLIENT ADVISOR — EXACT SB FLOW
// ======================================

const advisorState = {
  step: "init",
  previousStep: null, // 🔥 ADD THIS
  gender: null,
  category: null,
  color: null
};

// ================= INIT =================

document.addEventListener("DOMContentLoaded", () => {
  document.getElementById("advisor-btn").onclick = openAdvisor;
  document.getElementById("advisor-send").onclick = handleSend;
  document.getElementById("advisor-close").onclick = closeAdvisor;

  document.getElementById("advisor-text").addEventListener("keypress", e => {
    if (e.key === "Enter") handleSend();
  });
});

// ================= OPEN =================

function openAdvisor() {
  const box = document.getElementById("advisor-box");
  const container = document.getElementById("advisor-messages");

  box.style.display = "flex";
  setTimeout(() => box.classList.add("active"), 10);

  const fromCart = sessionStorage.getItem("fromCart");
  const cart = JSON.parse(localStorage.getItem("cart")) || [];

  let rendered = false; // 🔥 track if anything rendered

  if (fromCart && cart.length > 0) {
    const saved = localStorage.getItem(ADVISOR_STORAGE_KEY);

    if (saved) {
      const data = JSON.parse(saved);

      container.innerHTML = "";

      data.messages.forEach(msg => {
        const div = document.createElement("div");
        div.className = msg.type === "bot" ? "sb-bot-msg" : "sb-user-msg";
        div.innerText = msg.text;
        container.appendChild(div);
      });

      Object.assign(advisorState, data.state);
      rendered = true; // ✅ something showed
    }
  }

  // 🔥 FAIL-SAFE (THIS FIXES YOUR ISSUE)
  if (!rendered) {
    container.innerHTML = "";
    resetState();
    renderControlBar();
    welcomeFlow();
  }

  sessionStorage.removeItem("fromCart");
}

function closeAdvisor() {
  const box = document.getElementById("advisor-box");
  box.classList.remove("active");

  setTimeout(() => {
    box.style.display = "none";
  }, 300);
}

function resetState() {
  advisorState.step = "init";
  advisorState.gender = null;
  advisorState.category = null;
  advisorState.color = null;
}

// ================= CONTROL BAR =================

function renderControlBar() {
  const container = document.getElementById("advisor-messages");

  const bar = document.createElement("div");
  bar.className = "sb-control-bar";

  bar.innerHTML = `
    <button class="sb-option sb-option-secondary" onclick="restartFlow()">Start Over</button>
    <button class="sb-option sb-option-secondary" onclick="goToCart()">Shopping Bag</button>
  `;

  container.appendChild(bar);
}

function restartFlow() {
  feedbackShown = false; // 🔥 reset

  const container = document.getElementById("advisor-messages");
  container.innerHTML = "";
  resetState();
  renderControlBar();
  welcomeFlow();
}

function goToCart() {
  // ✅ mark that user is going to cart
  sessionStorage.setItem("fromCart", "true");

  closeAdvisor();

  setTimeout(() => {
    openCart();
  }, 300);
}

// ================= MESSAGE =================

function addMsg(text, type = "bot") {
  const container = document.getElementById("advisor-messages");

  const div = document.createElement("div");
  div.className = type === "bot" ? "sb-bot-msg" : "sb-user-msg";
  div.innerText = text;

  container.appendChild(div);
  scrollBottom();
}

function addOptions(options) {
  const container = document.getElementById("advisor-messages");

  const wrap = document.createElement("div");
  wrap.className = "sb-options";

  options.forEach(opt => {
    const btn = document.createElement("button");
    btn.className = "sb-option";
    btn.innerText = opt.label;
    btn.onclick = () => handleFlow(opt.value);
    wrap.appendChild(btn);
  });

  container.appendChild(wrap);
  scrollBottom();
}

function clearOptions() {
  document.querySelectorAll(".sb-options").forEach(el => el.remove());
}

function scrollBottom() {
  const box = document.getElementById("advisor-messages");
  box.scrollTop = box.scrollHeight;
}

// ================= FLOW =================

function welcomeFlow() {
  addMsg("Welcome to Gucci. Who are you shopping for?");

  addOptions([
    { label: "Women", value: "women" },
    { label: "Men", value: "men" },
    { label: "Kids", value: "kids" }
  ]);

  advisorState.step = "gender";
}

function handleFlow(value) {

  if (advisorState.step === "feedback_choice") {

  clearOptions();
  addMsg(formatUserText(value), "user");

  if (value === "liked_yes") {

  if (!advisorState.category) {
    showCategories();
    return;
  }

  addMsg("Great — let’s explore more colours.");
  showColors();
}

  else if (value === "liked_no") {

  addMsg("No worries — let’s explore other categories.");

  // 🔥 RESET BEFORE SWITCHING
  advisorState.category = null;
  advisorState.color = null;

  showCategories();
}

  else if (value === "liked_more") {
    addMsg("Here are more options for you.");

    const moreProducts = getProducts()
      .sort(() => 0.5 - Math.random())
      .slice(0, 6);

    renderProductRow(moreProducts);

    recommendationCount++;

    showEndOptions(); // your existing buttons
    advisorState.step = "browse";
  }

  return;
}
  clearOptions();
  addMsg(formatUserText(value), "user");

  if (value === "restart") return restartFlow();
  if (value === "change_category") {
  advisorState.category = null;
  advisorState.color = null;
  return showCategories();
}
  if (value === "cart") return goToCart();

  // ================= GENDER =================
  if (advisorState.step === "gender") {
    advisorState.gender = value;
    showCategories();
  }

  // ================= CATEGORY =================
  else if (advisorState.step === "category") {
    advisorState.category = value;
    showInitialProducts();
  }

  // ================= COLOR =================
  else if (advisorState.step === "color") {

  if (value.startsWith("color_")) {
    advisorState.color = value.replace("color_", "").toLowerCase();
  } else {
    advisorState.color = value.toLowerCase();
  }

  showProducts();
  }

  // ================= 🔥 SINGLE PRODUCT =================
  else if (advisorState.step === "single_product") {

    if (value === "go_back") {

  // 🔥 go back based on previous step
  if (advisorState.previousStep === "browse") {
    advisorState.color = null;
    showInitialProducts();
  }

  else if (advisorState.previousStep === "category") {
    showCategories();
  }

  else {
    // fallback
    restartFlow();
  }

  return;
  }
  }

  // ================= BROWSE =================
  else if (advisorState.step === "browse") {

    if (value.startsWith("color_")) {
      advisorState.color = value.replace("color_", "");
      showProducts();
    }
    // 🔥 GLOBAL SAFETY (MUST BE LAST LINE)
    setTimeout(() => {
    const container = document.getElementById("advisor-messages");

    if (!container.innerHTML.trim()) {
      console.warn("⚠️ Blank screen → recovering");
      restartFlow();
    }
  }, 0);
  }
}

// ================= CATEGORY =================

function showCategories() {
  advisorState.previousStep = advisorState.step;
  advisorState.step = "category";

  addMsg("Select a category.");

  // ================= WOMEN =================
  if (advisorState.gender === "women") {
    addOptions([
      { label: "Handbags", value: "bags" },
      { label: "Tops", value: "tops" },
      { label: "Bottoms", value: "bottoms" },
      { label: "Dresses", value: "dresses" },              // ✅ MUST MATCH JS
      { label: "Jackets & Knitwear", value: "jackets-knitwear" }, // ✅ MUST MATCH JS
      { label: "Footwear", value: "shoes" },
      { label: "Jewellery", value: "jewellery" }
    ]);
  }

  // ================= MEN =================
  else if (advisorState.gender === "men") {
    addOptions([
      { label: "Bags", value: "bags" },                   // ✅ ADDED
      { label: "Tops", value: "tops" },
      { label: "Bottoms", value: "bottoms" },
      { label: "Jackets & Knitwear", value: "jackets-knitwear" }, // ✅ MATCH
      { label: "Footwear", value: "shoes" },
      { label: "Accessories", value: "accessories" }      // ✅ ADDED
    ]);
  }

  // ================= KIDS =================
  else if (advisorState.gender === "kids") {
    addOptions([
      { label: "Bags", value: "bags" },
      { label: "Tops", value: "tops" },
      { label: "Bottoms", value: "bottoms" },
      { label: "Footwear", value: "shoes" }
    ]);
  }
}

// ================= PRODUCT SOURCE =================

function getProducts() {
  const data = window.PRODUCTS;
  if (!data) return [];

  const g = advisorState.gender;
  const c = advisorState.category;

  // ================= WOMEN =================
  if (g === "women") {
    const rtw = data.women_rtw || [];

    if (c === "bags") return data.women_bags || [];
    if (c === "shoes") return data.women_shoes || [];

    if (c === "tops")
      return rtw.filter(p => p.subcategory === "Tops");

    if (c === "bottoms")
      return rtw.filter(p =>
        ["Bottoms", "Skirts"].includes(p.subcategory)
      );

    if (c === "dresses")
      return rtw.filter(p => p.subcategory === "Dresses");

    if (c === "jackets-knitwear")
      return rtw.filter(p =>
        ["Jackets", "Knitwear"].includes(p.subcategory)
      );

    if (c === "jewellery")
      return rtw.filter(p => p.subcategory === "Jewelry");
  }

  // ================= MEN =================
  if (g === "men") {
    const rtw = data.men_rtw || [];

    if (c === "bags") return data.men_bags || [];
      
    if (c === "shoes") return data.men_shoes || [];

    if (c === "tops")
      return rtw.filter(p => p.subcategory === "Tops");

    if (c === "bottoms")
      return rtw.filter(p => p.subcategory === "Bottoms");

    if (c === "jackets-knitwear")
      return rtw.filter(p =>
        ["Jackets", "Knitwear"].includes(p.subcategory)
      );

    if (c === "accessories") return data.accessories || [];
  }

  // ================= KIDS =================
  if (g === "kids") {
    // get all products across all arrays
    const allProducts = Object.values(data).flat();

    return allProducts.filter(p =>
      p.category === "children" &&
      p.subcategory.toLowerCase() === c.toLowerCase()
    );
  }

  return [];
}
// ================= COLORS =================

function showColors() {
advisorState.previousStep = advisorState.step;
advisorState.step = "color";

  const products = getProducts();

  if (!products.length) {
    addMsg("No products found.");
    return;
  }

  const colors = [...new Set(
    products.map(p => p.name.split(" ")[0])
  )];

  addMsg("Choose a colour.");

  addOptions(colors.map(c => ({
    label: c,
    value: `color_${c.toLowerCase()}`
  })));
}

// ================= PRODUCTS =================

function showProducts() {
  document.querySelectorAll(".sb-product-wrapper").forEach(el => el.remove());
  clearOptions();

  const color = (advisorState.color || "").toLowerCase();

  const products = getProducts().filter(p =>
    p.name.toLowerCase().startsWith(color)
  );

  if (!products.length) {
    addMsg("No products found in this colour.");
    return;
  }

// SINGLE PRODUCT
if (products.length === 1) {
  addMsg("Only one option available in this colour.");

  renderProductRow(products);

  if (recommendationCount >= 3) {
  askUserSatisfaction();
  recommendationCount = 0;
// 🔥 ensure something is rendered before exit
setTimeout(() => {
  const container = document.getElementById("advisor-messages");
  if (!container.innerHTML.trim()) {
    welcomeFlow();
  }
}, 0);

return;
}

  showEndOptions("single"); // 🔥

  advisorState.previousStep = advisorState.step; // 🔥 ADD
  advisorState.step = "single_product";

  recommendationCount++;

  return;
}

// NORMAL CASE
addMsg("Here are a few curated selections.");

const displayProducts = products.slice(0, 10);

  // 🔥 ADD THIS
  preloadImages(displayProducts);

  renderProductRow(displayProducts);

  recommendationCount++;
  if (recommendationCount >= 3) {
  askUserSatisfaction();
  recommendationCount = 0;
// 🔥 ensure something is rendered before exit
setTimeout(() => {
  const container = document.getElementById("advisor-messages");
  if (!container.innerHTML.trim()) {
    welcomeFlow();
  }
}, 0);

return;
}

showEndOptions(); // 🔥 always same

advisorState.previousStep = advisorState.step; // 🔥 ADD
advisorState.step = "browse";

}

// ================= SCROLLING =================

function scrollProducts(btn, direction) {
  const wrapper = btn.parentElement;
  const row = wrapper.querySelector(".sb-product-row");

  const scrollAmount = 300;

  row.scrollBy({
    left: direction * scrollAmount,
    behavior: "smooth"
  });
}

// ================= INPUT =================

function handleSend() {
  const input = document.getElementById("advisor-text");
  const text = input.value.trim();

  if (!text) return;

  input.value = "";
  addMsg(text, "user");

  welcomeFlow();
}

const selectedSizes = {};

function selectSize(btn, productId) {
  const parent = btn.parentElement;

  parent.querySelectorAll(".sb-size-btn").forEach(b =>
    b.classList.remove("active")
  );

  btn.classList.add("active");

  // Store selected size
  selectedSizes[productId] = btn.innerText;

  // Enable Add to Bag
  const addBtn = document.getElementById(`add-btn-${productId}`);

  if (addBtn) {
    addBtn.disabled = false;
  }
}
// ================= CART INTEGRATION =================
function addToBagFromBot(productId) {
  const product = Object.values(PRODUCTS)
    .flat()
    .find(p => p.id === productId);

  if (!product) return;

  const selectedSize = selectedSizes[productId];

  const sub = product.subcategory?.toLowerCase() || "";

  const isShoe =
    product.category.includes("shoes") ||
    ["shoe","sneaker","boot","loafer","sandal","flat","pump","driver"]
      .some(k => sub.includes(k));

  const isBag = sub.includes("bag");

  const isAccessory =
    sub.includes("access") ||
    sub.includes("belt") ||
    sub.includes("leather") ||
    sub.includes("sunglass") ||
    sub.includes("eyewear") ||
    sub.includes("wallet") ||
    sub.includes("card") ||
    sub.includes("case") ||
    sub.includes("pouch");

  const isJewellery =
    sub.includes("jewel") ||
    sub.includes("jewellery") ||
    sub.includes("jewelry");

  const isClothing =
    !isBag &&
    !isAccessory &&
    !isJewellery &&
    !isShoe;

  // Size is compulsory ONLY for shoes and clothing
  if ((isShoe || isClothing) && !selectedSize) {
    addMsg("Please select a size first.");
    return;
  }

  const cartProduct = {
    id: product.id,
    name: product.name,
    price: product.price,
    image: product.image,
    size: selectedSize || "One Size",
    color: product.name.split(" ")[0]
  };

  addToCart(cartProduct);

  addMsg(`${product.name} has been added to your bag.`);

  if (!feedbackShown) {
    setTimeout(() => {
      showFeedback();
      feedbackShown = true;
    }, 400);
  }
}
// ================= INITIAL PRODUCTS =================
function showInitialProducts() {
  document.querySelectorAll(".sb-product-wrapper").forEach(el => el.remove());
  clearOptions();
  const allProducts = getProducts();

  if (!allProducts.length) {
    addMsg("No products found.");
    return;
  }

  // 🎲 RANDOM 6
  const shuffled = [...allProducts].sort(() => 0.5 - Math.random());
  const products = shuffled.slice(0, 6);

    // 🔥 ADD THIS LINE
    preloadImages(products);

    addMsg("Here are a few curated picks for you.");

    renderProductRow(products);

    recommendationCount++;
    if (recommendationCount >= 3) {
    askUserSatisfaction();
    recommendationCount = 0;

    // 🔥 ensure something is rendered before exit
    setTimeout(() => {
      const container = document.getElementById("advisor-messages");
      if (!container.innerHTML.trim()) {
        welcomeFlow();
      }
    }, 0);

    return;
    }

  // 🔥 SHOW COLORS DIRECTLY (NO QUESTION)
  showColorOptions(allProducts);

  advisorState.previousStep = advisorState.step; // 🔥 ADD
  advisorState.step = "browse";

}
 // ================= COLOR OPTIONS =================
function showColorOptions(products) {
  const colors = [...new Set(
    products.map(p => p.name.split(" ")[0])
  )];

  addMsg("Would you like to explore other colours?");

  addOptions(colors.map(c => ({
    label: c,
    value: `color_${c.toLowerCase()}`
  })));
}
 // ================= PRODUCT RENDERING =================
function renderProductRow(products) {
  const container = document.getElementById("advisor-messages");

  const wrapper = document.createElement("div");
  wrapper.className = "sb-product-wrapper";

  wrapper.innerHTML = `
    <button class="sb-scroll-btn left" onclick="scrollProducts(this, -1)">‹</button>
    <div class="sb-product-row"></div>
    <button class="sb-scroll-btn right" onclick="scrollProducts(this, 1)">›</button>
  `;

  const row = wrapper.querySelector(".sb-product-row");

  products.forEach(product => {
    const card = document.createElement("div");
    card.className = "sb-product-card";

    const sub = product.subcategory?.toLowerCase() || "";

    // 🔥 FIXED LOGIC
    const isShoe =
      product.category.includes("shoes") || 
      ["shoe","sneaker","boot","loafer","sandal","flat","pump","driver"]
        .some(k => sub.includes(k));

    const isBag = sub.includes("bag");

    const isAccessory =
      sub.includes("access") ||
      sub.includes("belt") ||
      sub.includes("leather") ||
      sub.includes("sunglass") ||
      sub.includes("eyewear") ||
      sub.includes("wallet") ||
      sub.includes("card") ||
      sub.includes("case") ||
      sub.includes("pouch");

    const isJewellery =
      sub.includes("jewel") ||
      sub.includes("jewellery") ||
      sub.includes("jewelry");

    let sizeHTML = "";

if (isShoe) {
  const sizes = Array.from({ length: 11 }, (_, i) => i + 2);

  sizeHTML = `
    <div class="sb-size-options">
      ${sizes.map(size => `
        <button 
          class="sb-size-btn" 
          onclick="selectSize(this, '${product.id}')">
          ${size}
        </button>
      `).join("")}
    </div>
  `;
}

const isClothing =
  !isBag &&
  !isAccessory &&
  !isJewellery &&
  !isShoe;

if (isClothing) {
  const sizes = ["XXS","XS","S","M","L","XL","XXL"];

  sizeHTML = `
    <div class="sb-size-options">
      ${sizes.map(size => `
        <button 
          class="sb-size-btn" 
          onclick="selectSize(this, '${product.id}')">
          ${size}
        </button>
      `).join("")}
    </div>
  `;
}

const buttonText = "Add to Bag";
const requiresSize = isShoe || isClothing;

card.innerHTML = `
  <img src="${product.image}">
  <div class="sb-product-name">${product.name}</div>
  <div class="sb-product-price">₹${product.price}</div>

  ${sizeHTML}

  <button 
    class="sb-add-btn" 
    id="add-btn-${product.id}"
    ${requiresSize ? "disabled" : ""}
    onclick="addToBagFromBot('${product.id}')">
    ${buttonText}
  </button>
`;

    row.appendChild(card);
  });

  container.appendChild(wrapper);
  scrollBottom();
}
// ================= FEEDBACK =================
function showFeedback() {
  const container = document.getElementById("advisor-messages");

  const div = document.createElement("div");
  div.className = "sb-bot-msg";

  div.innerHTML = `
    <div>Was this a good match for you?</div>
    
    <div class="sb-stars">
      ${[1,2,3,4,5].map(i => `
        <span class="sb-star" data-value="${i}">★</span>
      `).join("")}
    </div>
  `;

  container.appendChild(div);

  // ⭐ INTERACTION
  const stars = div.querySelectorAll(".sb-star");

  stars.forEach((star, index) => {
    star.addEventListener("mouseenter", () => {
      highlightStars(stars, index);
    });

    star.addEventListener("click", () => {
      selectStars(stars, index);
    });
  });

  div.addEventListener("mouseleave", () => {
    resetStars(stars);
  });

  scrollBottom();
}
// ================= RATING =================
function selectRating(rating, el) {
  const stars = el.parentElement.querySelectorAll(".sb-star");

  stars.forEach((star, index) => {
    if (index < rating) {
      star.classList.add("active");
    } else {
      star.classList.remove("active");
    }
  });

  // store rating
  console.log("User rating:", rating);

  setTimeout(() => {
    addMsg("Thank you for your feedback.");
  }, 400);
}
function showEndOptions(type = "default") {
  clearOptions();

  // 🔥 SINGLE PRODUCT CASE
  if (type === "single") {
    addOptions([
      { label: "Go Back", value: "go_back" },
      { label: "See Another Category", value: "change_category" }
    ]);
    return;
  }

  // 🔥 DEFAULT CASE (ALWAYS SAME)
  addOptions([
    { label: "Start Over", value: "restart" },
    { label: "See Another Category", value: "change_category" }
  ]);
}

function highlightStars(stars, index) {
  stars.forEach((star, i) => {
    star.classList.toggle("hovered", i <= index);
  });
}

function resetStars(stars) {
  stars.forEach(star => star.classList.remove("hovered"));
}

function selectStars(stars, index) {
  stars.forEach((star, i) => {
    star.classList.toggle("active", i <= index);
  });

  console.log("Rating:", index + 1);

  const selected = index + 1;

// 🔥 disable further interaction (optional but good UX)
stars.forEach(star => {
  star.style.pointerEvents = "none";
});

// 🎯 RESPONSE LOGIC
setTimeout(() => {

  if (selected >= 4) {
    addMsg("Glad to hear that.");
  }
  else if (selected === 3) {
    addMsg("Thanks for your feedback.");
  }
  else {
    addMsg("Thanks for sharing. I’ll try to improve the suggestions.");
  }

}, 400);
}

function askUserSatisfaction() {
  const container = document.getElementById("advisor-messages");

  clearOptions();

  addMsg("Have you found something you like?");

  addOptions([
    { label: "Yes", value: "liked_yes" },
    { label: "Not really", value: "liked_no" },
    { label: "Show more", value: "liked_more" }
  ]);

  advisorState.step = "feedback_choice";

  scrollBottom();

  // 🔥 SAFETY CHECK
  if (!container.innerHTML.trim()) {
    welcomeFlow();
  }
}

function preloadImages(products) {
  products.forEach(p => {
    const img = new Image();
    img.src = p.image;
  });
}
// ================= UTILITIES =================
function formatUserText(value) {
  if (!value) return "";

  // 🔥 COLOR
  if (value.startsWith("color_")) {
    return value.replace("color_", "").replace(/^\w/, c => c.toUpperCase());
  }

  // 🔥 FEEDBACK
  if (value === "liked_yes") return "Yes";
  if (value === "liked_no") return "Not really";
  if (value === "liked_more") return "Show more";

  // 🔥 NAVIGATION
  if (value === "change_category") return "See another category";
  if (value === "restart") return "Start over";
  if (value === "go_back") return "Go back";
  if (value === "cart") return "Shopping bag";

  // 🔥 DEFAULT (clean underscores)
  return value
    .replace(/_/g, " ")
    .replace(/^\w/, c => c.toUpperCase());
}