const databaseName = "mijn-recepten";
const databaseVersion = 2;
let database;
let products = [];
let recipes = [];
const screens = [...document.querySelectorAll(".screen")];

const form = document.querySelector("#product-form");
const idInput = document.querySelector("#product-id");
const nameInput = document.querySelector("#product-name");
const kcalInput = document.querySelector("#product-kcal");
const unitInput = document.querySelector("#product-unit");
const searchInput = document.querySelector("#product-search");
const saveButton = document.querySelector("#save-product");
const cancelButton = document.querySelector("#cancel-edit");
const list = document.querySelector("#product-list");
const count = document.querySelector("#product-count");
const status = document.querySelector("#status");
const addCommonProductsButton = document.querySelector("#add-common-products");
const addExtraProductsButton = document.querySelector("#add-extra-products");
const addCommonRecipesButton = document.querySelector("#add-common-recipes");
const addExtraRecipesButton = document.querySelector("#add-extra-recipes");
const recipeForm = document.querySelector("#recipe-form");
const recipeIdInput = document.querySelector("#recipe-id");
const recipeNameInput = document.querySelector("#recipe-name");
const recipeCategoryInput = document.querySelector("#recipe-category");
const recipeServingsInput = document.querySelector("#recipe-servings");
const recipePreparationInput = document.querySelector("#recipe-preparation");
const ingredientList = document.querySelector("#ingredient-list");
const recipeList = document.querySelector("#recipe-list");
const recipeCount = document.querySelector("#recipe-count");
const recipeStatus = document.querySelector("#recipe-status");
const noProductsHint = document.querySelector("#no-products-hint");
const saveRecipeButton = document.querySelector("#save-recipe");
const cancelRecipeEditButton = document.querySelector("#cancel-recipe-edit");
const targetCaloriesInput = document.querySelector("#target-kcal");
const mealFilter = document.querySelector("#meal-filter");
const ingredientFilterInput = document.querySelector("#ingredient-filter");
const ingredientSuggestions = document.querySelector("#ingredient-suggestions");
const finderHint = document.querySelector("#finder-hint");
const recipeMatches = document.querySelector("#recipe-matches");
const recipeDetailName = document.querySelector("#recipe-detail-name");
const recipeDetailMeta = document.querySelector("#recipe-detail-meta");
const recipeDetailCalories = document.querySelector("#recipe-detail-calories");
const recipeDetailIngredientTotal = document.querySelector("#recipe-detail-ingredient-total");
const recipeDetailIngredients = document.querySelector("#recipe-detail-ingredients");
const recipeDetailPreparation = document.querySelector("#recipe-detail-preparation");
const exportBackupButton = document.querySelector("#export-backup");
const backupFileInput = document.querySelector("#backup-file");
const backupStatus = document.querySelector("#backup-status");

function showStatus(message, isError = false) {
  status.textContent = message;
  status.classList.toggle("error", isError);
}

function showRecipeStatus(message, isError = false) {
  recipeStatus.textContent = message;
  recipeStatus.classList.toggle("error", isError);
}

function showBackupStatus(message, isError = false) {
  backupStatus.textContent = message;
  backupStatus.classList.toggle("error", isError);
}

function showCurrentScreen() {
  const requestedRoute = window.location.hash.slice(1);
  let activeScreen;

  if (requestedRoute.startsWith("recipe/")) {
    let recipeId;
    try {
      recipeId = decodeURIComponent(requestedRoute.slice("recipe/".length));
    } catch (error) {
      recipeId = "";
    }
    const recipe = recipes.find((item) => item.id === recipeId);
    activeScreen = screens.find((screen) => screen.id === "recipe-detail-screen");
    if (recipe && activeScreen) {
      renderRecipeDetail(recipe);
    } else {
      activeScreen = null;
    }
  }

  activeScreen = activeScreen || screens.find((screen) => screen.id === requestedRoute) || screens[0];
  screens.forEach((screen) => {
    screen.hidden = screen !== activeScreen;
  });
}

function openDatabase() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(databaseName, databaseVersion);

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains("products")) {
        db.createObjectStore("products", { keyPath: "id" });
      }
      if (!db.objectStoreNames.contains("recipes")) {
        db.createObjectStore("recipes", { keyPath: "id" });
      }
    };
    request.onsuccess = () => {
      request.result.onversionchange = () => request.result.close();
      resolve(request.result);
    };
    request.onerror = () => reject(request.error || new Error("De database kon niet worden geopend."));
    request.onblocked = () => reject(new Error("De database is geblokkeerd door een ander geopend app-venster."));
  });
}

function readRecipes() {
  return new Promise((resolve, reject) => {
    const request = database.transaction("recipes", "readonly").objectStore("recipes").getAll();
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error("Recepten konden niet worden gelezen."));
  });
}

function readProducts() {
  return new Promise((resolve, reject) => {
    const request = database.transaction("products", "readonly").objectStore("products").getAll();
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error("Producten konden niet worden gelezen."));
  });
}

function readAllData() {
  return new Promise((resolve, reject) => {
    const transaction = database.transaction(["products", "recipes"], "readonly");
    const productsRequest = transaction.objectStore("products").getAll();
    const recipesRequest = transaction.objectStore("recipes").getAll();

    transaction.oncomplete = () => resolve({
      products: productsRequest.result,
      recipes: recipesRequest.result,
    });
    transaction.onerror = () => reject(transaction.error || new Error("Gegevens konden niet worden gelezen."));
    transaction.onabort = () => reject(transaction.error || new Error("Lezen van gegevens is afgebroken."));
  });
}

function saveProduct(product) {
  return new Promise((resolve, reject) => {
    const transaction = database.transaction("products", "readwrite");
    transaction.objectStore("products").put(product);
    transaction.oncomplete = resolve;
    transaction.onerror = () => reject(transaction.error || new Error("Product kon niet worden opgeslagen."));
    transaction.onabort = () => reject(transaction.error || new Error("Opslaan van het product is afgebroken."));
  });
}

function addProductsToDatabase(productsToAdd) {
  return new Promise((resolve, reject) => {
    const transaction = database.transaction("products", "readwrite");
    const store = transaction.objectStore("products");
    productsToAdd.forEach((product) => store.add(product));
    transaction.oncomplete = resolve;
    transaction.onerror = () => reject(transaction.error || new Error("Basisproducten konden niet worden opgeslagen."));
    transaction.onabort = () => reject(transaction.error || new Error("Toevoegen van basisproducten is afgebroken."));
  });
}

function removeProduct(id) {
  return new Promise((resolve, reject) => {
    const transaction = database.transaction("products", "readwrite");
    transaction.objectStore("products").delete(id);
    transaction.oncomplete = resolve;
    transaction.onerror = () => reject(transaction.error || new Error("Product kon niet worden verwijderd."));
    transaction.onabort = () => reject(transaction.error || new Error("Verwijderen van het product is afgebroken."));
  });
}

function saveRecipe(recipe) {
  return new Promise((resolve, reject) => {
    const transaction = database.transaction("recipes", "readwrite");
    transaction.objectStore("recipes").put(recipe);
    transaction.oncomplete = resolve;
    transaction.onerror = () => reject(transaction.error || new Error("Recept kon niet worden opgeslagen."));
    transaction.onabort = () => reject(transaction.error || new Error("Opslaan van het recept is afgebroken."));
  });
}

function saveStarterRecipes(recipesToAdd, recipesToUpdate) {
  return new Promise((resolve, reject) => {
    const transaction = database.transaction("recipes", "readwrite");
    const store = transaction.objectStore("recipes");
    recipesToUpdate.forEach((recipe) => store.put(recipe));
    recipesToAdd.forEach((recipe) => store.add(recipe));
    transaction.oncomplete = resolve;
    transaction.onerror = () => reject(transaction.error || new Error("Basisrecepten konden niet worden opgeslagen."));
    transaction.onabort = () => reject(transaction.error || new Error("Toevoegen van basisrecepten is afgebroken."));
  });
}

function removeRecipe(id) {
  return new Promise((resolve, reject) => {
    const transaction = database.transaction("recipes", "readwrite");
    transaction.objectStore("recipes").delete(id);
    transaction.oncomplete = resolve;
    transaction.onerror = () => reject(transaction.error || new Error("Recept kon niet worden verwijderd."));
    transaction.onabort = () => reject(transaction.error || new Error("Verwijderen van het recept is afgebroken."));
  });
}

function replaceBackupData(backup) {
  return new Promise((resolve, reject) => {
    const transaction = database.transaction(["products", "recipes"], "readwrite");
    const productStore = transaction.objectStore("products");
    const recipeStore = transaction.objectStore("recipes");

    productStore.clear();
    recipeStore.clear();
    backup.products.forEach((product) => productStore.put(product));
    backup.recipes.forEach((recipe) => recipeStore.put(recipe));

    transaction.oncomplete = resolve;
    transaction.onerror = () => reject(transaction.error || new Error("De back-up kon niet worden geïmporteerd."));
    transaction.onabort = () => reject(transaction.error || new Error("Importeren van de back-up is afgebroken."));
  });
}

function validateBackup(data) {
  if (!data || typeof data !== "object" || Array.isArray(data)
    || data.format !== "mijn-recepten-backup" || data.version !== 1
    || !Array.isArray(data.products) || !Array.isArray(data.recipes)) {
    throw new Error("Dit bestand is geen geldige back-up van Mijn recepten.");
  }

  const productIds = new Set();
  for (const product of data.products) {
    if (!product || typeof product.id !== "string" || !product.id
      || productIds.has(product.id)
      || typeof product.name !== "string" || !product.name.trim() || product.name.length > 100
      || !Number.isFinite(product.kcal) || product.kcal < 0
      || !["g", "ml"].includes(product.unit)) {
      throw new Error("De back-up bevat een ongeldig voedingsproduct.");
    }
    productIds.add(product.id);
  }

  const recipeIds = new Set();
  for (const recipe of data.recipes) {
    if (!recipe || typeof recipe.id !== "string" || !recipe.id
      || recipeIds.has(recipe.id)
      || typeof recipe.name !== "string" || !recipe.name.trim() || recipe.name.length > 120
      || typeof recipe.category !== "string" || !recipe.category.trim() || recipe.category.length > 60
      || !Number.isInteger(recipe.servings) || recipe.servings < 1
      || typeof recipe.preparation !== "string" || !recipe.preparation.trim() || recipe.preparation.length > 5000
      || !Array.isArray(recipe.ingredients) || recipe.ingredients.length === 0) {
      throw new Error("De back-up bevat een ongeldig recept.");
    }
    recipeIds.add(recipe.id);

    for (const ingredient of recipe.ingredients) {
      if (!ingredient || !productIds.has(ingredient.productId)
        || !Number.isFinite(ingredient.quantity) || ingredient.quantity <= 0) {
        throw new Error("Een recept in de back-up verwijst naar een ongeldig ingrediënt.");
      }
    }
  }

  return data;
}

async function exportBackup() {
  try {
    const { products, recipes } = await readAllData();
    const backup = {
      format: "mijn-recepten-backup",
      version: 1,
      exportedAt: new Date().toISOString(),
      products,
      recipes,
    };
    const blob = new Blob([JSON.stringify(backup, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `mijn-recepten-back-up-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.append(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    showBackupStatus("Je back-up is gedownload.");
  } catch (error) {
    showBackupStatus(error.message, true);
  }
}

async function importBackup(file) {
  if (!file) {
    return;
  }
  try {
    let data;
    try {
      data = JSON.parse(await file.text());
    } catch {
      throw new Error("Dit bestand bevat geen geldige JSON.");
    }
    const backup = validateBackup(data);
    const confirmed = window.confirm(
      `Deze back-up bevat ${backup.products.length} producten en ${backup.recipes.length} recepten. ` +
      "Importeren vervangt alle huidige producten en recepten. Doorgaan?"
    );
    if (!confirmed) {
      showBackupStatus("Importeren geannuleerd; je huidige gegevens zijn niet gewijzigd.");
      return;
    }

    await replaceBackupData(backup);
    products = await readProducts();
    recipes = await readRecipes();
    renderProducts();
    refreshIngredientProductOptions();
    updateRecipeFormAvailability();
    renderRecipes();
    resetForm();
    resetRecipeForm();
    showBackupStatus("De back-up is geïmporteerd.");
  } catch (error) {
    showBackupStatus(error.message, true);
  } finally {
    backupFileInput.value = "";
  }
}

function renderProducts() {
  const searchTerm = searchInput.value.trim().toLocaleLowerCase("nl");
  const visibleProducts = products
    .filter((product) => product.name.toLocaleLowerCase("nl").includes(searchTerm))
    .sort((first, second) => first.name.localeCompare(second.name, "nl"));

  count.textContent = `${products.length} ${products.length === 1 ? "product" : "producten"}`;
  list.replaceChildren();

  if (visibleProducts.length === 0) {
    const message = document.createElement("li");
    message.className = "empty-message";
    message.textContent = searchTerm ? "Geen producten gevonden." : "Je hebt nog geen producten toegevoegd.";
    list.append(message);
    return;
  }

  for (const product of visibleProducts) {
    const item = document.createElement("li");
    item.className = "product-item";

    const info = document.createElement("div");
    info.className = "product-info";
    const productName = document.createElement("strong");
    productName.className = "product-name";
    productName.textContent = product.name;
    const calories = document.createElement("span");
    calories.className = "product-calories";
    calories.textContent = `${product.kcal} kcal per 100 ${product.unit}`;
    info.append(productName, calories);

    const actions = document.createElement("div");
    actions.className = "product-actions";
    const editButton = document.createElement("button");
    editButton.type = "button";
    editButton.className = "button-secondary";
    editButton.textContent = "Bewerken";
    editButton.setAttribute("aria-label", `Bewerk ${product.name}`);
    editButton.addEventListener("click", () => beginEdit(product));
    const deleteButton = document.createElement("button");
    deleteButton.type = "button";
    deleteButton.className = "delete-button";
    deleteButton.textContent = "Verwijderen";
    deleteButton.setAttribute("aria-label", `Verwijder ${product.name}`);
    deleteButton.addEventListener("click", () => deleteProduct(product));
    actions.append(editButton, deleteButton);

    item.append(info, actions);
    list.append(item);
  }
}

function renderIngredientSuggestions() {
  const productNames = [...new Set(products.map((product) => product.name))]
    .sort((first, second) => first.localeCompare(second, "nl"));
  ingredientSuggestions.replaceChildren(
    ...productNames.map((name) => {
      const option = document.createElement("option");
      option.value = name;
      return option;
    })
  );
}

function productKey(name, unit) {
  return `${name.trim().toLocaleLowerCase("nl")}|${unit}`;
}

function productSlug(name) {
  return name.normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase("nl")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

async function loadProductPack(fileName, expectedCount, label) {
  const response = await fetch(`./${fileName}`);
  if (!response.ok) {
    throw new Error(`${label} konden niet worden geladen (HTTP ${response.status}).`);
  }
  const data = await response.json();
  if (!data || !Array.isArray(data.products) || data.products.length !== expectedCount) {
    throw new Error(`De lijst met ${label} is onvolledig of ongeldig.`);
  }
  return data.products;
}

function loadCommonProducts() {
  return loadProductPack("basisproducten.json", 200, "basisproducten");
}

function loadExtraProducts() {
  return loadProductPack("extra-producten.json", 210, "extra ingrediënten");
}

async function ensureCommonProducts(commonProducts) {
  products = await readProducts();
  const existingIds = new Set(products.map((product) => product.id));
  const existingKeys = new Set(products.map((product) => productKey(product.name, product.unit)));
  const productsToAdd = [];
  for (const item of commonProducts) {
    if (typeof item.name !== "string" || !item.name.trim()
      || !Number.isFinite(item.kcal) || item.kcal < 0
      || !["g", "ml"].includes(item.unit)) {
      throw new Error("De basisproductenlijst bevat een ongeldig product.");
    }

    const key = productKey(item.name, item.unit);
    if (existingKeys.has(key)) {
      continue;
    }
    existingKeys.add(key);

    const idBase = `basis-${productSlug(item.name)}-${item.unit}`;
    let id = idBase;
    let suffix = 2;
    while (existingIds.has(id)) {
      id = `${idBase}-${suffix}`;
      suffix += 1;
    }
    existingIds.add(id);
    productsToAdd.push({ id, name: item.name, kcal: item.kcal, unit: item.unit });
  }

  if (productsToAdd.length > 0) {
    await addProductsToDatabase(productsToAdd);
  }
  await refreshProducts();
  return {
    added: productsToAdd.length,
    skipped: commonProducts.length - productsToAdd.length,
  };
}

function setSeedButtonsDisabled(disabled) {
  [addCommonProductsButton, addExtraProductsButton, addCommonRecipesButton, addExtraRecipesButton]
    .forEach((button) => {
      button.disabled = disabled;
    });
}

async function addCommonProducts() {
  setSeedButtonsDisabled(true);
  try {
    const commonProducts = await loadCommonProducts();
    const result = await ensureCommonProducts(commonProducts);
    showStatus(`${result.added} basisproducten toegevoegd; ${result.skipped} bestaande producten overgeslagen.`);
  } catch (error) {
    showStatus(error.message, true);
  } finally {
    setSeedButtonsDisabled(false);
  }
}

async function addExtraProducts() {
  setSeedButtonsDisabled(true);
  try {
    const extraProducts = await loadExtraProducts();
    const result = await ensureCommonProducts(extraProducts);
    showStatus(`${result.added} extra ingrediënten toegevoegd; ${result.skipped} bestaande producten overgeslagen.`);
  } catch (error) {
    showStatus(error.message, true);
  } finally {
    setSeedButtonsDisabled(false);
  }
}

function validateRecipePack(recipeData, expectedCount, availableProducts, label) {
  if (!recipeData || !Array.isArray(recipeData.recipes) || recipeData.recipes.length !== expectedCount) {
    throw new Error(`De lijst met ${label} is onvolledig of ongeldig.`);
  }

  const availableProductNames = new Set(
    availableProducts.map((product) => product.name.toLocaleLowerCase("nl"))
  );
  const starterIds = new Set();
  for (const recipe of recipeData.recipes) {
    if (!recipe || typeof recipe.id !== "string" || !recipe.id || starterIds.has(recipe.id)
      || typeof recipe.name !== "string" || !recipe.name.trim()
      || !["Ontbijt", "Middagmaal", "Avondeten", "Snacks"].includes(recipe.category)
      || !Number.isInteger(recipe.servings) || recipe.servings < 1
      || typeof recipe.preparation !== "string" || !recipe.preparation.trim()
      || !Array.isArray(recipe.ingredients) || recipe.ingredients.length === 0) {
      throw new Error(`De lijst met ${label} bevat een ongeldig recept.`);
    }
    starterIds.add(recipe.id);
    for (const ingredient of recipe.ingredients) {
      if (!ingredient || typeof ingredient.name !== "string"
        || !availableProductNames.has(ingredient.name.toLocaleLowerCase("nl"))
        || !Number.isFinite(ingredient.quantity) || ingredient.quantity <= 0) {
        throw new Error(`Een ingrediënt in "${recipe.name}" is ongeldig of ontbreekt in de productenlijst.`);
      }
    }
  }
}

async function mergeRecipePack(sourceRecipes, packProducts, idPrefix) {
  const productResult = await ensureCommonProducts(packProducts);
  recipes = await readRecipes();
  const existingKeys = new Set(recipes.map((recipe) =>
    `${recipe.name.trim().toLocaleLowerCase("nl")}|${recipe.category.trim().toLocaleLowerCase("nl")}`
  ));
  const existingById = new Map(recipes.map((recipe) => [recipe.id, recipe]));
  const productsByKey = new Map(products.map((product) => [productKey(product.name, product.unit), product]));
  const packProductByName = new Map(packProducts.map((product) => [product.name.toLocaleLowerCase("nl"), product]));
  const recipesToAdd = [];
  const recipesToUpdate = [];

  for (const sourceRecipe of sourceRecipes) {
    const id = `${idPrefix}${sourceRecipe.id}`;
    const key = `${sourceRecipe.name.trim().toLocaleLowerCase("nl")}|${sourceRecipe.category.trim().toLocaleLowerCase("nl")}`;
    const existingRecipe = existingById.get(id);
    if (existingRecipe) {
      if (existingRecipe.servings !== sourceRecipe.servings) {
        recipesToUpdate.push({ ...existingRecipe, servings: sourceRecipe.servings });
      }
      continue;
    }
    if (existingKeys.has(key)) {
      continue;
    }

    const ingredients = sourceRecipe.ingredients.map((ingredient) => {
      const packProduct = packProductByName.get(ingredient.name.toLocaleLowerCase("nl"));
      const product = productsByKey.get(productKey(packProduct.name, packProduct.unit));
      if (!product) {
        throw new Error(`Product "${packProduct.name}" ontbreekt in de database.`);
      }
      return { productId: product.id, quantity: ingredient.quantity };
    });

    recipesToAdd.push({
      id,
      name: sourceRecipe.name.trim(),
      category: sourceRecipe.category,
      servings: sourceRecipe.servings,
      ingredients,
      preparation: sourceRecipe.preparation.trim(),
    });
    existingKeys.add(key);
  }

  await saveStarterRecipes(recipesToAdd, recipesToUpdate);
  await refreshRecipes();
  return {
    added: recipesToAdd.length,
    updated: recipesToUpdate.length,
    skipped: sourceRecipes.length - recipesToAdd.length - recipesToUpdate.length,
    productsAdded: productResult.added,
  };
}

function recipePackStatus(label, result) {
  const updateMessage = result.updated
    ? ` ${result.updated} bestaande recepten bijgewerkt naar 1 portie.`
    : "";
  return `${result.added} ${label} toegevoegd; ${result.skipped} bestaande overgeslagen.` +
    `${updateMessage} ${result.productsAdded} ontbrekende ingrediënten ook toegevoegd.`;
}

async function addCommonRecipes() {
  setSeedButtonsDisabled(true);
  try {
    const [commonProducts, recipeResponse] = await Promise.all([
      loadCommonProducts(),
      fetch("./basisrecepten.json"),
    ]);
    if (!recipeResponse.ok) {
      throw new Error(`De basisrecepten konden niet worden geladen (HTTP ${recipeResponse.status}).`);
    }
    const recipeData = await recipeResponse.json();
    validateRecipePack(recipeData, 51, commonProducts, "basisrecepten");
    const result = await mergeRecipePack(recipeData.recipes, commonProducts, "basisrecept-");
    showRecipeStatus(recipePackStatus("basisrecepten", result));
  } catch (error) {
    showRecipeStatus(error.message, true);
  } finally {
    setSeedButtonsDisabled(false);
  }
}

async function addExtraRecipes() {
  setSeedButtonsDisabled(true);
  try {
    const [commonProducts, extraProducts, recipeResponse] = await Promise.all([
      loadCommonProducts(),
      loadExtraProducts(),
      fetch("./extra-recepten.json"),
    ]);
    if (!recipeResponse.ok) {
      throw new Error(`De extra recepten konden niet worden geladen (HTTP ${recipeResponse.status}).`);
    }
    const recipeData = await recipeResponse.json();
    const availableProducts = [...commonProducts, ...extraProducts];
    validateRecipePack(recipeData, 112, availableProducts, "extra recepten");
    const result = await mergeRecipePack(
      recipeData.recipes,
      availableProducts,
      "extra-recept-"
    );
    showRecipeStatus(recipePackStatus("extra recepten", result));
  } catch (error) {
    showRecipeStatus(error.message, true);
  } finally {
    setSeedButtonsDisabled(false);
  }
}

function beginEdit(product) {
  idInput.value = product.id;
  nameInput.value = product.name;
  kcalInput.value = product.kcal;
  unitInput.value = product.unit;
  saveButton.textContent = "Wijzigingen opslaan";
  cancelButton.hidden = false;
  nameInput.focus();
}

function resetForm() {
  form.reset();
  idInput.value = "";
  saveButton.textContent = "Product toevoegen";
  cancelButton.hidden = true;
}

async function refreshProducts() {
  products = await readProducts();
  renderProducts();
  renderIngredientSuggestions();
  refreshIngredientProductOptions();
  renderRecipes();
  updateRecipeFormAvailability();
}

async function refreshRecipes() {
  recipes = await readRecipes();
  renderRecipes();
}

function updateRecipeFormAvailability() {
  const noProducts = products.length === 0;
  noProductsHint.hidden = !noProducts;
  recipeForm.querySelectorAll("input, select, textarea, button").forEach((control) => {
    if (control === cancelRecipeEditButton) {
      return;
    }
    control.disabled = noProducts;
  });
  if (noProducts && recipeIdInput.value) {
    resetRecipeForm();
  }
}

function refreshIngredientProductOptions() {
  for (const select of ingredientList.querySelectorAll(".ingredient-product")) {
    const selectedProductId = select.value;
    select.replaceChildren();

    const placeholder = document.createElement("option");
    placeholder.value = "";
    placeholder.textContent = products.length ? "Kies een product" : "Voeg eerst een product toe";
    select.append(placeholder);

    for (const product of products) {
      const option = document.createElement("option");
      option.value = product.id;
      option.textContent = `${product.name} (${product.kcal} kcal / 100 ${product.unit})`;
      select.append(option);
    }

    if (products.some((product) => product.id === selectedProductId)) {
      select.value = selectedProductId;
    }
  }
}

function addIngredientRow(ingredient = {}) {
  const row = document.createElement("div");
  row.className = "ingredient-row";

  const productLabel = document.createElement("label");
  productLabel.textContent = "Product";
  const productSelect = document.createElement("select");
  productSelect.className = "ingredient-product";
  productSelect.required = true;
  const placeholder = document.createElement("option");
  placeholder.value = "";
  placeholder.textContent = products.length ? "Kies een product" : "Voeg eerst een product toe";
  productSelect.append(placeholder);

  for (const product of products) {
    const option = document.createElement("option");
    option.value = product.id;
    option.textContent = `${product.name} (${product.kcal} kcal / 100 ${product.unit})`;
    productSelect.append(option);
  }
  if (ingredient.productId && products.some((product) => product.id === ingredient.productId)) {
    productSelect.value = ingredient.productId;
  }
  productLabel.append(productSelect);

  const quantityLabel = document.createElement("label");
  quantityLabel.textContent = "Hoeveelheid (g of ml)";
  const quantityInput = document.createElement("input");
  quantityInput.className = "ingredient-quantity";
  quantityInput.type = "number";
  quantityInput.min = "0.001";
  quantityInput.step = "any";
  quantityInput.required = true;
  quantityInput.value = ingredient.quantity || "";
  quantityLabel.append(quantityInput);

  const removeButton = document.createElement("button");
  removeButton.type = "button";
  removeButton.className = "button-secondary";
  removeButton.textContent = "Verwijderen";
  removeButton.setAttribute("aria-label", "Verwijder dit ingrediënt");
  removeButton.addEventListener("click", () => row.remove());

  row.append(productLabel, quantityLabel, removeButton);
  ingredientList.append(row);
}

function calculateRecipeCalories(recipe) {
  let total = 0;
  for (const ingredient of recipe.ingredients) {
    const product = products.find((item) => item.id === ingredient.productId);
    if (!product) {
      return null;
    }
    total += product.kcal * ingredient.quantity / 100;
  }
  return total;
}

function calculateRecipeIngredientTotals(recipe) {
  const totals = { g: 0, ml: 0 };
  for (const ingredient of recipe.ingredients) {
    const product = products.find((item) => item.id === ingredient.productId);
    if (!product) {
      return null;
    }
    totals[product.unit] += ingredient.quantity;
  }
  return totals;
}

function formatRecipeIngredientTotals(recipe) {
  const totals = calculateRecipeIngredientTotals(recipe);
  if (!totals) {
    return "Totale hoeveelheid niet beschikbaar: een ingrediënt ontbreekt.";
  }

  const parts = ["g", "ml"]
    .filter((unit) => totals[unit] > 0)
    .map((unit) => `${formatCalories(totals[unit])} ${unit}`);
  const label = totals.ml > 0 && totals.g === 0
    ? "Totale hoeveelheid"
    : totals.ml > 0
      ? "Totale hoeveelheid"
      : "Totaal gewicht";
  return `${label} in dit recept: ${parts.join(" + ") || "0 g"}`;
}

function formatCalories(value) {
  return new Intl.NumberFormat("nl-NL", { maximumFractionDigits: 1 }).format(value);
}

function recipeDetailUrl(recipe) {
  return `#recipe/${encodeURIComponent(recipe.id)}`;
}

function renderRecipeDetail(recipe) {
  recipeDetailName.textContent = recipe.name;
  recipeDetailMeta.textContent = `${recipe.category} · ${recipe.servings} ${recipe.servings === 1 ? "portie" : "porties"}`;
  const totalCalories = calculateRecipeCalories(recipe);
  recipeDetailCalories.textContent = totalCalories === null
    ? "Een ingrediënt verwijst naar een verwijderd product."
    : `${formatCalories(totalCalories)} kcal totaal · ${formatCalories(totalCalories / recipe.servings)} kcal per portie`;
  recipeDetailIngredientTotal.textContent = formatRecipeIngredientTotals(recipe);
  recipeDetailIngredients.replaceChildren();
  for (const ingredient of recipe.ingredients) {
    const item = document.createElement("li");
    const product = products.find((candidate) => candidate.id === ingredient.productId);
    item.textContent = product
      ? `${product.name} — ${formatCalories(ingredient.quantity)} ${product.unit}`
      : "Een ingrediënt verwijst naar een verwijderd product.";
    recipeDetailIngredients.append(item);
  }
  recipeDetailPreparation.textContent = recipe.preparation;
}

function renderRecipes() {
  const sortedRecipes = [...recipes].sort((first, second) => first.name.localeCompare(second.name, "nl"));
  recipeCount.textContent = `${recipes.length} ${recipes.length === 1 ? "recept" : "recepten"}`;
  recipeList.replaceChildren();
  renderRecipeMatches();

  if (sortedRecipes.length === 0) {
    const message = document.createElement("li");
    message.className = "empty-message";
    message.textContent = "Je hebt nog geen recepten toegevoegd.";
    recipeList.append(message);
    return;
  }

  for (const recipe of sortedRecipes) {
    const item = document.createElement("li");
    item.className = "recipe-card";
    const header = document.createElement("div");
    header.className = "recipe-card-header";
    const info = document.createElement("div");
    const title = document.createElement("h3");
    const titleLink = document.createElement("a");
    titleLink.className = "recipe-title-link";
    titleLink.href = recipeDetailUrl(recipe);
    titleLink.textContent = recipe.name;
    title.append(titleLink);
    const meta = document.createElement("p");
    meta.className = "recipe-meta";
    meta.textContent = `${recipe.category} · ${recipe.servings} ${recipe.servings === 1 ? "portie" : "porties"}`;
    info.append(title, meta);

    const totalCalories = calculateRecipeCalories(recipe);
    const calories = document.createElement("p");
    calories.className = "recipe-calories";
    if (totalCalories === null) {
      calories.textContent = "Een ingrediënt verwijst naar een verwijderd product.";
    } else {
      const total = document.createElement("strong");
      total.textContent = `${formatCalories(totalCalories)} kcal totaal`;
      calories.append(total, document.createTextNode(` · ${formatCalories(totalCalories / recipe.servings)} kcal per portie`));
    }
    info.append(calories);

    const ingredientTotal = document.createElement("p");
    ingredientTotal.className = "recipe-ingredient-total";
    ingredientTotal.textContent = formatRecipeIngredientTotals(recipe);
    info.append(ingredientTotal);

    header.append(info);
    item.append(header);

    const actions = document.createElement("div");
    actions.className = "product-actions";
    const editButton = document.createElement("button");
    editButton.type = "button";
    editButton.className = "button-secondary";
    editButton.textContent = "Bewerken";
    editButton.setAttribute("aria-label", `Bewerk ${recipe.name}`);
    editButton.addEventListener("click", () => beginRecipeEdit(recipe));
    const deleteButton = document.createElement("button");
    deleteButton.type = "button";
    deleteButton.className = "delete-button";
    deleteButton.textContent = "Verwijderen";
    deleteButton.setAttribute("aria-label", `Verwijder ${recipe.name}`);
    deleteButton.addEventListener("click", () => deleteRecipe(recipe));
    actions.append(editButton, deleteButton);
    item.append(actions);
    recipeList.append(item);
  }
}

function renderRecipeMatches() {
  recipeMatches.replaceChildren();
  const targetValue = targetCaloriesInput.value.trim();
  const target = targetValue === "" ? null : Number(targetValue);
  const ingredientQuery = ingredientFilterInput.value.trim().toLocaleLowerCase("nl");
  if (target !== null && (!Number.isFinite(target) || target <= 0)) {
    finderHint.textContent = "Vul een kcal-doel groter dan 0 in.";
    return;
  }
  if (target === null && ingredientQuery === "") {
    finderHint.textContent = "Vul een kcal-doel in of kies een ingrediënt om recepten te zien.";
    return;
  }
  if (recipes.length === 0) {
    finderHint.textContent = "Je hebt nog geen recepten opgeslagen. Ga naar Recepten en voeg basisrecepten toe.";
    return;
  }

  const tolerance = target === null ? Infinity : target * 0.15;
  const selectedMeal = mealFilter.value;
  const matchingRecipes = recipes
    .map((recipe) => {
      const totalCalories = calculateRecipeCalories(recipe);
      if (totalCalories === null) {
        return null;
      }
      const caloriesPerServing = totalCalories / recipe.servings;
      const difference = target === null ? 0 : Math.abs(caloriesPerServing - target);
      const mealMatches = selectedMeal === "all"
        || recipe.category.trim().toLocaleLowerCase("nl") === selectedMeal;
      const ingredientMatches = ingredientQuery === ""
        || recipe.ingredients.some((ingredient) => {
          const product = products.find((item) => item.id === ingredient.productId);
          return product && product.name.toLocaleLowerCase("nl").includes(ingredientQuery);
        });
      return difference <= tolerance && mealMatches && ingredientMatches
        ? { recipe, caloriesPerServing, difference }
        : null;
    })
    .filter((match) => match !== null)
    .sort((first, second) =>
      first.difference - second.difference || first.recipe.name.localeCompare(second.recipe.name, "nl")
    );

  const filters = [];
  if (target !== null) {
    filters.push(`binnen 15% van je doel van ${formatCalories(target)} kcal`);
  }
  if (selectedMeal !== "all") {
    filters.push(`voor ${mealFilter.selectedOptions[0].textContent.toLocaleLowerCase("nl")}`);
  }
  if (ingredientQuery !== "") {
    filters.push(`met een ingrediënt dat "${ingredientFilterInput.value.trim()}" bevat`);
  }
  const filterDescription = filters.length ? ` ${filters.join(" en ")}` : "";
  finderHint.textContent = matchingRecipes.length
    ? `${matchingRecipes.length} ${matchingRecipes.length === 1 ? "recept" : "recepten"} gevonden${filterDescription}.`
    : `Geen recepten gevonden${filterDescription}.`;

  for (const match of matchingRecipes) {
    const item = document.createElement("li");
    item.className = "recipe-match";
    const link = document.createElement("a");
    link.className = "recipe-match-link";
    link.href = recipeDetailUrl(match.recipe);
    const name = document.createElement("strong");
    name.className = "recipe-match-name";
    name.textContent = `${match.recipe.name} · ${match.recipe.category}`;
    const calories = document.createElement("span");
    calories.className = "recipe-match-calories";
    calories.textContent = `${formatCalories(match.caloriesPerServing)} kcal per portie · ${formatRecipeIngredientTotals(match.recipe).replace(/^(Totaal gewicht|Totale hoeveelheid) in dit recept: /, "")}`;
    link.append(name, calories);
    item.append(link);
    recipeMatches.append(item);
  }
}

function beginRecipeEdit(recipe) {
  recipeIdInput.value = recipe.id;
  recipeNameInput.value = recipe.name;
  recipeCategoryInput.value = recipe.category;
  recipeServingsInput.value = recipe.servings;
  recipePreparationInput.value = recipe.preparation;
  ingredientList.replaceChildren();
  for (const ingredient of recipe.ingredients) {
    addIngredientRow(ingredient);
  }
  saveRecipeButton.textContent = "Wijzigingen opslaan";
  cancelRecipeEditButton.hidden = false;
  recipeNameInput.focus();
}

function resetRecipeForm() {
  recipeForm.reset();
  recipeIdInput.value = "";
  recipeServingsInput.value = "1";
  ingredientList.replaceChildren();
  if (products.length > 0) {
    addIngredientRow();
  }
  saveRecipeButton.textContent = "Recept toevoegen";
  cancelRecipeEditButton.hidden = true;
}

async function deleteRecipe(recipe) {
  if (!window.confirm(`Weet je zeker dat je "${recipe.name}" wilt verwijderen?`)) {
    return;
  }
  try {
    await removeRecipe(recipe.id);
    await refreshRecipes();
    if (recipeIdInput.value === recipe.id) {
      resetRecipeForm();
    }
    showRecipeStatus(`${recipe.name} is verwijderd.`);
  } catch (error) {
    showRecipeStatus(error.message, true);
  }
}

async function deleteProduct(product) {
  if (recipes.some((recipe) => recipe.ingredients.some((ingredient) => ingredient.productId === product.id))) {
    showStatus(`"${product.name}" wordt in een recept gebruikt. Verwijder het eerst uit dat recept.`, true);
    return;
  }
  if (!window.confirm(`Weet je zeker dat je "${product.name}" wilt verwijderen?`)) {
    return;
  }

  try {
    await removeProduct(product.id);
    await refreshProducts();
    if (idInput.value === product.id) {
      resetForm();
    }
    showStatus(`${product.name} is verwijderd.`);
  } catch (error) {
    showStatus(error.message, true);
  }
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  const product = {
    id: idInput.value || crypto.randomUUID(),
    name: nameInput.value.trim(),
    kcal: Number(kcalInput.value),
    unit: unitInput.value,
  };

  try {
    await saveProduct(product);
    await refreshProducts();
    resetRecipeForm();
    resetForm();
    showStatus(`${product.name} is opgeslagen.`);
  } catch (error) {
    showStatus(error.message, true);
  }
});

recipeForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const rows = [...ingredientList.querySelectorAll(".ingredient-row")];
  const ingredients = rows.map((row) => ({
    productId: row.querySelector(".ingredient-product").value,
    quantity: Number(row.querySelector(".ingredient-quantity").value),
  }));
  const invalidIngredient = ingredients.some((ingredient) =>
    !ingredient.productId || !Number.isFinite(ingredient.quantity) || ingredient.quantity <= 0
  );
  const name = recipeNameInput.value.trim();
  const category = recipeCategoryInput.value.trim();
  const preparation = recipePreparationInput.value.trim();

  if (!name || !category || !preparation || ingredients.length === 0 || invalidIngredient) {
    showRecipeStatus("Vul alle receptgegevens in en voeg minstens één geldig ingrediënt toe.", true);
    return;
  }

  const recipe = {
    id: recipeIdInput.value || crypto.randomUUID(),
    name,
    category,
    servings: Number(recipeServingsInput.value),
    ingredients,
    preparation,
  };
  if (!Number.isInteger(recipe.servings) || recipe.servings < 1) {
    showRecipeStatus("Het aantal porties moet minimaal 1 zijn.", true);
    return;
  }

  try {
    await saveRecipe(recipe);
    await refreshRecipes();
    resetRecipeForm();
    showRecipeStatus(`${recipe.name} is opgeslagen.`);
  } catch (error) {
    showRecipeStatus(error.message, true);
  }
});

cancelButton.addEventListener("click", resetForm);
searchInput.addEventListener("input", renderProducts);
addCommonProductsButton.addEventListener("click", addCommonProducts);
addExtraProductsButton.addEventListener("click", addExtraProducts);
document.querySelector("#add-ingredient").addEventListener("click", () => addIngredientRow());
addCommonRecipesButton.addEventListener("click", addCommonRecipes);
addExtraRecipesButton.addEventListener("click", addExtraRecipes);
cancelRecipeEditButton.addEventListener("click", resetRecipeForm);
targetCaloriesInput.addEventListener("input", renderRecipeMatches);
mealFilter.addEventListener("change", renderRecipeMatches);
ingredientFilterInput.addEventListener("input", renderRecipeMatches);
exportBackupButton.addEventListener("click", exportBackup);
backupFileInput.addEventListener("change", () => importBackup(backupFileInput.files[0]));
window.addEventListener("hashchange", showCurrentScreen);
showCurrentScreen();

async function start() {
  if (!("indexedDB" in window)) {
    showStatus("Deze browser ondersteunt IndexedDB niet; gegevens kunnen niet worden opgeslagen.", true);
    return;
  }

  try {
    database = await openDatabase();
    setSeedButtonsDisabled(false);
    recipes = await readRecipes();
    await refreshProducts();
    resetRecipeForm();
    renderRecipes();
    showCurrentScreen();
  } catch (error) {
    showStatus(error.message, true);
  }
}

start();

if ("serviceWorker" in navigator && location.protocol !== "file:") {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./service-worker.js")
      .catch((error) => showStatus(`Offlinefunctie kon niet worden ingesteld: ${error.message}`, true));
  });
}
