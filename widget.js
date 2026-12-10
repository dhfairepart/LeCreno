/* lecréno.fr — widget « Intégrer sur mon site »
   ---------------------------------------------------------------
   À déployer à la racine du site, à côté de index.html :
   https://lecreno.fr/widget.js
   Code d'intégration donné au prestataire (onglet Paramètres) :
     <script src="https://lecreno.fr/widget.js"
             data-etablissement="nom-de-l-etablissement" async></script>
   Le script insère une iframe vers la vitrine publique du
   prestataire, juste après la balise <script>. La réservation se
   fait dans l'iframe (vitrine + wizard 4 étapes) : aucun code
   côté site du prestataire, aucune clé à copier.
   Option : data-hauteur="900" pour régler la hauteur (défaut 760).
   --------------------------------------------------------------- */
(function(){
  var me = document.currentScript;
  if(!me){
    var scripts = document.getElementsByTagName("script");
    me = scripts[scripts.length - 1];
  }
  if(!me || !me.parentNode) return;
  var slug = (me.getAttribute("data-etablissement") || "").trim();
  var h = parseInt(me.getAttribute("data-hauteur") || "760", 10);
  if(!h || h < 300) h = 760;
  var url = "https://lecreno.fr/?etablissement=" + encodeURIComponent(slug);
  var frame = document.createElement("iframe");
  frame.src = url;
  frame.style.width = "100%";
  frame.style.height = h + "px";
  frame.style.border = "0";
  frame.style.display = "block";
  frame.setAttribute("title", "Réserver — lecréno.fr");
  frame.setAttribute("loading", "lazy");
  me.parentNode.insertBefore(frame, me.nextSibling);
})();
