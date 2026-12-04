(function () {
  'use strict';

  var TEXTS = {
    it: { home: 'Gestisci le tue spese, da solo o in gruppo.', invite: 'Sei stato invitato in un gruppo', reset: 'Reimposta la password', openHint: "Se l'app non si apre da sola, tocca il pulsante.", open: 'Apri Fleexo', install: "Non hai ancora l'app? Installala, poi riapri questo link.", invalid: 'Questo link non è valido o è incompleto.', privacy: 'Privacy', terms: 'Termini', support: 'Assistenza' },
    en: { home: 'Manage your expenses, alone or with a group.', invite: "You've been invited to a group", reset: 'Reset your password', openHint: "If the app doesn't open by itself, tap the button.", open: 'Open Fleexo', install: "Don't have the app yet? Install it, then open this link again.", invalid: 'This link is invalid or incomplete.', privacy: 'Privacy', terms: 'Terms', support: 'Support' },
    es: { home: 'Gestiona tus gastos, solo o en grupo.', invite: 'Te han invitado a un grupo', reset: 'Restablece tu contraseña', openHint: 'Si la app no se abre sola, toca el botón.', open: 'Abrir Fleexo', install: '¿Aún no tienes la app? Instálala y vuelve a abrir este enlace.', invalid: 'Este enlace no es válido o está incompleto.', privacy: 'Privacidad', terms: 'Términos', support: 'Soporte' },
    fr: { home: 'Gérez vos dépenses, seul ou en groupe.', invite: 'Vous avez été invité dans un groupe', reset: 'Réinitialisez votre mot de passe', openHint: "Si l'app ne s'ouvre pas, touchez le bouton.", open: 'Ouvrir Fleexo', install: "Vous n'avez pas encore l'app ? Installez-la, puis rouvrez ce lien.", invalid: "Ce lien n'est pas valide ou est incomplet.", privacy: 'Confidentialité', terms: 'Conditions', support: 'Assistance' },
    de: { home: 'Verwalte deine Ausgaben, allein oder in der Gruppe.', invite: 'Du wurdest in eine Gruppe eingeladen', reset: 'Passwort zurücksetzen', openHint: 'Falls sich die App nicht von selbst öffnet, tippe auf den Button.', open: 'Fleexo öffnen', install: 'Du hast die App noch nicht? Installiere sie und öffne diesen Link erneut.', invalid: 'Dieser Link ist ungültig oder unvollständig.', privacy: 'Datenschutz', terms: 'Nutzungsbedingungen', support: 'Support' },
  };

  // Only tokens we generate may reach the app: nothing else is put in a deep link.
  var UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
  // Group invite token: 32 random bytes in base64url (GroupInvitesService).
  var INVITE_TOKEN = /^[A-Za-z0-9_-]{43}$/;
  var LINKS = {
    invite: { param: 'token', format: INVITE_TOKEN, url: 'fleexo://invite/' },
    reset: { param: 'token', format: UUID, url: 'fleexo://reset-password?token=' },
  };

  var lang = (navigator.languages || [navigator.language])
    .map(function (tag) { return String(tag).slice(0, 2).toLowerCase(); })
    .filter(function (tag) { return TEXTS[tag]; })[0] || 'en';
  document.documentElement.lang = lang;
  document.querySelectorAll('[data-text]').forEach(function (element) {
    element.textContent = TEXTS[lang][element.dataset.text];
  });
  // There is no German privacy policy, terms are in English only.
  document.querySelectorAll('[data-privacy]').forEach(function (element) {
    element.href = (lang === 'de' ? 'en' : lang) + '/privacy';
  });

  var link = LINKS[document.body.dataset.link];
  if (!link) return;

  var value = new URLSearchParams(location.search).get(link.param) || '';
  if (!link.format.test(value)) {
    document.getElementById('valid').hidden = true;
    document.getElementById('invalid').hidden = false;
    return;
  }

  var target = link.url + value;
  document.getElementById('open').href = target;
  location.href = target;
})();
