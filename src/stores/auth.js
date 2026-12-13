import { defineStore } from 'pinia';
import { computed, ref } from 'vue';
import { authApi, investmentApi, tokenStorage } from '@/services/api';

export const useAuthStore = defineStore('auth', () => {
  const user = ref(null);
  let restoring;

  const isSignedIn = computed(() => Boolean(user.value));
  const isAdmin = computed(() => user.value?.isAdmin === true);
  const hasAcceptedRiskWaiver = computed(() => user.value?.hasAcceptedRiskWaiver === true);
  const canOpenDossiers = computed(() => hasAcceptedRiskWaiver.value && (user.value.isMember || user.value.isAdmin));

  function signOut() {
    tokenStorage.clear();
    user.value = null;
  }

  /** Loads the signed-in user once per page load. Access flags always come from the server. */
  function restore() {
    restoring ??= (async () => {
      if (!tokenStorage.get()) return;
      try {
        user.value = (await authApi.me()).user;
      } catch (err) {
        if (err.status === 401) signOut();
        else restoring = undefined; // network trouble: try again on the next navigation
      }
    })();
    return restoring;
  }

  async function startSession(promise) {
    const session = await promise;
    tokenStorage.set(session.token);
    user.value = session.user;
  }

  async function acceptWaiver(body) {
    await investmentApi.acceptWaiver(body);
    user.value = { ...user.value, hasAcceptedRiskWaiver: true };
  }

  return {
    user, isSignedIn, isAdmin, hasAcceptedRiskWaiver, canOpenDossiers,
    restore, signOut, acceptWaiver,
    login: (body) => startSession(authApi.login(body)),
    register: (body) => startSession(authApi.register(body)),
    google: (credential) => startSession(authApi.google(credential)),
  };
});
