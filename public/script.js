const authForm = document.getElementById('form-auth')
authForm.addEventListener("submit", authorize)
const logOutButton = document.getElementById('log-out-btn')
logOutButton.addEventListener('click', switchToUnauthorizedView)

const prevButton = document.getElementById("prev");
const nextButton = document.getElementById("next");
prevButton.addEventListener("click", ToPrevPage);
nextButton.addEventListener("click", ToNextPage);
let currentPage = 1;
initAuth()


function ToNextPage(){
  currentPage++;
  updatePage(currentPage);
}
function ToPrevPage(){
  currentPage--;
  updatePage(currentPage);
}

async function updatePage(page){
  const products = await loadProducts(page);
  if(products){
    renderProducts(products);
    updatePageNumber(page);
    verifyButtons(page);
  }
}

function getCredentials(formData){
  const login = formData.get('login')
  const password = formData.get('password')
  return JSON.stringify({
    login: login,
    password: password
  })
}

async function authorize(event){
  event.preventDefault()
  const errorMessageContainer = document.getElementById("error-status-code")
  errorMessageContainer.textContent = ''
  const formData = new FormData(event.target);
  const credentialsJson = getCredentials(formData);
  const response = await fetch('/auth', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: credentialsJson
  });
  if(!response.ok){
    const Errortext = `Response status: ${response.status}`
    errorMessageContainer.textContent = Errortext
    return
  }
  const responseJson = await response.json()
  localStorage.setItem('token', responseJson.token)
  event.target.reset()
  switchToAuthorizedView()
  
}

function switchToAuthorizedView(){
  const authForm = document.getElementById('form-auth')
  const logOutOption = document.getElementById("option-log-out")
  const displayedLogin = document.getElementById("user-login")
  const pageContent = document.getElementById("for-authorized")

  authForm.hidden = true 
  displayedLogin.textContent = getLogin()
  logOutOption.hidden = false
  pageContent.hidden = false
  currentPage = 1;
  updatePage(currentPage);
}

function switchToUnauthorizedView(){
  localStorage.removeItem('token')

  const authForm = document.getElementById('form-auth')
  const logOutOption = document.getElementById("option-log-out")
  const displayedLogin = document.getElementById("user-login")
  const pageContent = document.getElementById("for-authorized")

  authForm.hidden = false 
  displayedLogin.textContent = ''
  logOutOption.hidden = true
  pageContent.hidden = true
  replaceProducts()
}


function getLogin(){
  const token = localStorage.getItem('token')
  if(!token){
    return
  }
  const [header, payload, signature] = token.split('.')
  if(!payload || !header || !signature){
    return
  }
  try{
    const payloadJson = fromBase64URLtoJSON(payload)
    return payloadJson.login
  }
  catch{
    return
  }
}

function initAuth(){
  const token = localStorage.getItem('token')
  if(token){
    const login = getLogin()
    if(login){
      switchToAuthorizedView()
      return
    }
  }
  switchToUnauthorizedView()
}


async function loadProducts(page){
    try{
        //https://http-api-1.zavhorodnii.org/api/products?page=${page}&limit=10
        const token = localStorage.getItem('token')
        if(!token){
          switchToUnauthorizedView()
          return
        }
        const content = await fetch(`/api/products?page=${page}&limit=10`, {
          method: 'GET',
          headers: {
            Authorization: `Bearer ${token}`
          }
        });
        if(content.status === 401){
          switchToUnauthorizedView()
          return
        }
        if(!content.ok){
          throw new Error(`Response status: ${content.status}`);
        }
        const contentJson = await content.json();
        const products = contentJson.data;
        return products;
    }
    catch(error){
      replaceProducts("Failed to fetch: "+error.message)
    }
}
function replaceProducts(content=''){
  const textContainer = document.getElementById("products");
  textContainer.replaceChildren(content);
}

function renderProducts(products){
  const productsContainer = document.getElementById("products");
  productsContainer.replaceChildren();
  for (const product of products){

    const productArticle = document.createElement("article");
    productArticle.setAttribute("class", "product");

    const divArcticleImage = document.createElement("div");
    divArcticleImage.setAttribute("class", "product-image");
    productArticle.appendChild(divArcticleImage);

    if(product.is_featured == 1){
      productArticle.classList.add("featured")
      const tagFeatured = document.createElement("span");
      tagFeatured.setAttribute("class", "tag");
      tagFeatured.textContent = "Featured";
      divArcticleImage.appendChild(tagFeatured);
    }
    if(product.sale_price != null){
      const discountTag = document.createElement("span");
      discountTag.setAttribute("class", "tag tag-sale");
      const discount = 100 - (product.sale_price*100)/product.price;
      discountTag.textContent = `-${Math.round(discount)}%`;
      divArcticleImage.appendChild(discountTag);
    }
    if(product.stock_quantity == 0){
      productArticle.classList.add("out-of-stock")
      const tagSoldOut = document.createElement("span");
      tagSoldOut.setAttribute("class", "tag tag-muted");
      tagSoldOut.textContent = "Sold Out";
      divArcticleImage.appendChild(tagSoldOut);
    }

    const productBody = document.createElement("div");
    productBody.setAttribute("class", "product-body");

    const title = document.createElement("h2");
    title.setAttribute("class", "product-title");
    title.textContent = product.name;
    productBody.appendChild(title);

    const description = document.createElement("p");
    description.setAttribute("class", "product-desc");
    description.textContent = product.description;
    productBody.appendChild(description);

    const productMeta = document.createElement("p");
    productMeta.setAttribute("class", "product-meta");
    productMeta.textContent = `★ ${product.rating_average} (${product.rating_count}) · In stock: ${product.stock_quantity}`;
    productBody.appendChild(productMeta);

    const productFooter = document.createElement("div");
    productFooter.setAttribute("class", "product-footer");
    productBody.appendChild(productFooter);

    const price = document.createElement("p");
    price.setAttribute("class", "price");
    productFooter.appendChild(price);
    
    if(product.sale_price != null){
      const oldPrice = document.createElement("span");
      oldPrice.setAttribute("class", "old-price");
      oldPrice.textContent = "$"+product.price ;
      price.appendChild(oldPrice);

      const salePrice = document.createElement("span");
      salePrice.setAttribute("class", "sale");
      salePrice.textContent = "$"+product.sale_price;
      price.appendChild(salePrice);
    }
    else{
      price.textContent = "$"+product.price;
    }
    
    const button = document.createElement("button");
    button.setAttribute("type", "button");
    button.setAttribute("class", "btn btn-primary btn-sm");
    button.textContent = "Add to cart";
    productFooter.appendChild(button);

    productArticle.appendChild(productBody);
    productsContainer.appendChild(productArticle);
  }

  
}

function updatePageNumber(page){
    const pageNumber = document.querySelector(".page-info");
    pageNumber.textContent = `Page ${page} of 6`;
  }

function verifyButtons(page){
  const firstPage = 1;
  const lastPage = 6;

  if(page <= firstPage){
    prevButton.disabled = true;
  }
  else{
    prevButton.disabled = false;
  }
  if(page >= lastPage){
    nextButton.disabled = true;
  }
  else{
    nextButton.disabled = false;
  }
}

function fromBase64URLtoJSON(base64URLStr){
  let base64 = base64URLStr.replace(/-/g, '+').replace(/_/g, '/');
  while (base64.length % 4 !== 0) {
    base64 += '=';
  }
  return JSON.parse(window.atob(base64))
}