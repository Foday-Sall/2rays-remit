// Sign-in and the API know this site by one address, so the www one hands over to it.
if (window.location.hostname === 'www.2raysremit.com') window.location.replace(window.location.href.replace('//www.', '//'));
