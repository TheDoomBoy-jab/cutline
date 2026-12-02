const endpoint = '/api/instagram/account-reels';

export async function requestInstagram(vault, params, body, signal) {
  const response = await fetch(endpoint + '?' + new URLSearchParams(params), {
    method:body ? 'POST' : 'GET',
    headers:{Authorization:await vault.auth(), ...(body ? {'Content-Type':'application/json'} : {})},
    body:body ? JSON.stringify(body) : undefined,
    signal,
  });
  const data = await response.json();
  if (!response.ok) throw Error(data.error || 'Instagram could not complete this request.');
  return data;
}
