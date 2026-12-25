// A real phone that opens the remote link gets only the owner's app. Everyone else gets the whole lab.
import(/^#phone-[a-z0-9]{7}$/.test(location.hash) ? './phone.js' : './lab.js');
