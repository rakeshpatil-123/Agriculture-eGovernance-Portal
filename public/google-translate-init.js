// Google Translate setup, moved out of index.html so the CSP (audit issue 11) can block inline scripts
function googleTranslateElementInit() {
  new google.translate.TranslateElement(
    {
      pageLanguage: "en", // default language
      includedLanguages:
        "hi,bn,te,mr,ta,ur,gu,kn,ml,pa,or,as,mai,ne,ks,sd,sa,doi,mni,bo,brx,sat,kok",
      // layout: google.translate.TranslateElement.InlineLayout.SIMPLE,
    },
    "google_translate_element"
  );
}
