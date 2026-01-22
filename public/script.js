const form = document.getElementById('leadForm');
const responseDiv = document.getElementById('response');

form.addEventListener('submit', async (e) => {
  e.preventDefault();

  const data = {
    phone: document.getElementById('phone').value,
    state: document.getElementById('state').value,
    gender: document.getElementById('gender').value,
    dob: document.getElementById('dob').value
  };

  try {
    const res = await fetch('/submit-lead', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });

    const resData = await res.json();

    responseDiv.innerHTML = `
      <p><strong>${resData.message}</strong></p>
      <pre>${JSON.stringify(resData.raw || resData, null, 2)}</pre>
    `;
    responseDiv.style.color = res.ok ? 'green' : 'red';

  } catch (err) {
    responseDiv.innerHTML = `<strong>Network error:</strong> ${err.message}`;
    responseDiv.style.color = 'red';
  }
});
