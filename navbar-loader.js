fetch("navbar.html")
  .then(response => {
    if (!response.ok) {
      throw new Error(`Navbar fetch failed: ${response.status} ${response.statusText}`);
    }
    return response.text();
  })
  .then(data => {
    document.getElementById("navbar").innerHTML = data;
    document.dispatchEvent(new CustomEvent('navbar-loaded'));
  })
  .catch(error => {
    console.error('Failed to load navbar:', error);
  });
