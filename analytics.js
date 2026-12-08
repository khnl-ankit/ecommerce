// Vercel Web Analytics Integration
// This file injects Vercel Analytics tracking code into the application

(function() {
  // Initialize analytics queue
  window.va = window.va || function () { (window.vaq = window.vaq || []).push(arguments); };
  
  // Load the Vercel Analytics script
  var script = document.createElement('script');
  script.defer = true;
  script.src = '/_vercel/insights/script.js';
  
  // Add SDK information as data attributes
  script.setAttribute('data-sdkn', '@vercel/analytics');
  script.setAttribute('data-sdkv', '2.0.1');
  
  script.onerror = function() {
    console.log('[Vercel Web Analytics] Failed to load script. Please enable Web Analytics for your project and deploy again.');
  };
  
  document.head.appendChild(script);
})();
