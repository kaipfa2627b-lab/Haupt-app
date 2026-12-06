const { beforeUserCreated, beforeUserSignedIn } = require("firebase-functions/v2/identity");

exports.supabaseRoleOnCreate = beforeUserCreated((event) => {
  return {
    customClaims: {
      role: "authenticated"
    }
  };
});

exports.supabaseRoleOnSignIn = beforeUserSignedIn((event) => {
  return {
    customClaims: {
      role: "authenticated"
    }
  };
});
