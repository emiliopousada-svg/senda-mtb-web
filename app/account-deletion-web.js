'use strict';

const ACCOUNT_DELETION_API = 'https://mtbpro.ddns.net';

async function accountDeletionResponsePayload(response) {
    let payload;
    try {
        payload = await response.json();
    } catch (_) {
        throw new Error(`El servidor devolvió una respuesta no válida (${response.status}).`);
    }
    if (!response.ok) {
        const message = payload && typeof payload.message === 'string'
            ? payload.message
            : `La solicitud no se completó (${response.status}).`;
        throw new Error(message);
    }
    return payload;
}

async function accountDeletionRequest({ email, password, confirmed, fetchImpl = fetch }) {
    if (!confirmed) throw new Error('Confirma que entiendes que la eliminación es permanente.');
    const authResponse = await fetchImpl(`${ACCOUNT_DELETION_API}/api/collections/users/auth-with-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identity: email, password }),
        cache: 'no-store',
        credentials: 'omit',
        referrerPolicy: 'no-referrer'
    });
    const auth = await accountDeletionResponsePayload(authResponse);
    if (typeof auth.token !== 'string' || !auth.token) {
        throw new Error('No se pudo autenticar la cuenta. Comprueba los datos e inténtalo de nuevo.');
    }

    const deletionResponse = await fetchImpl(`${ACCOUNT_DELETION_API}/api/mtb/account/delete`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            Authorization: auth.token
        },
        body: JSON.stringify({ password }),
        cache: 'no-store',
        credentials: 'omit',
        referrerPolicy: 'no-referrer'
    });
    return accountDeletionResponsePayload(deletionResponse);
}

if (typeof module !== 'undefined' && module.exports) {
    module.exports = { accountDeletionRequest };
}

if (typeof document !== 'undefined') {
    const form = document.getElementById('account-deletion-form');
    if (form) {
        const email = document.getElementById('account-email');
        const password = document.getElementById('account-password');
        const confirmation = document.getElementById('account-confirmation');
        const status = document.getElementById('account-deletion-status');
        const submit = document.getElementById('account-deletion-submit');
        form.addEventListener('submit', async event => {
            event.preventDefault();
            if (!form.reportValidity()) return;
            submit.disabled = true;
            status.textContent = 'Comprobando la cuenta y procesando la eliminación…';
            try {
                await accountDeletionRequest({
                    email: email.value.trim(),
                    password: password.value,
                    confirmed: confirmation.checked
                });
                status.textContent = 'La cuenta y los datos asociados del servidor se han eliminado correctamente.';
                form.reset();
            } catch (error) {
                status.textContent = error.message || 'No se pudo completar la eliminación. Inténtalo de nuevo.';
            } finally {
                password.value = '';
                submit.disabled = false;
            }
        });
    }
}
