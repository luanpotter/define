export type SecretsType = {
  WORDNIK_KEY: string;
};

export const Secrets = loadSecrets();

function loadSecrets(): SecretsType {
  return {
    WORDNIK_KEY: loadSecret("WORDNIK_KEY"),
  };
}

function loadSecret(key: string): string {
  const value = process.env[key];
  if (!value) {
    throw new Error(`${key} is not set`);
  }

  return value;
}
