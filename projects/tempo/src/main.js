// Placeholder: it shows that the script loaded from a path relative to the page
document.getElementById('status').textContent = `The script loaded from ${new URL(import.meta.url).pathname}`
