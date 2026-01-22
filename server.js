const express = require('express');
const bodyParser = require('body-parser');
const fetch = require('node-fetch');
const cors = require('cors');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(bodyParser.json());
app.use(express.static('public'));

// TrackDrive Constants
const TRACKDRIVE_PING_URL = 'https://chair-21-media.trackdrive.com/api/v1/inbound_webhooks/ping/check_for_for_buyer_availability_on_medicare';
const TRACKDRIVE_POST_URL = 'https://chair-21-media.trackdrive.com/api/v1/inbound_webhooks/post/check_for_for_buyer_availability_on_medicare';
const TRAFFIC_SOURCE_ID = '1042';
const TRACKDRIVE_NUMBER = '+18882712140';

// State abbreviation helper
function stateAbbreviation(fullState) {
  const states = {
    "Alabama": "AL", "Alaska": "AK", "Arizona": "AZ", "Arkansas": "AR", "California": "CA",
    "Colorado": "CO", "Connecticut": "CT", "Delaware": "DE", "District Of Columbia": "DC",
    "Florida": "FL", "Georgia": "GA", "Hawaii": "HI", "Idaho": "ID", "Illinois": "IL",
    "Indiana": "IN", "Iowa": "IA", "Kansas": "KS", "Kentucky": "KY", "Louisiana": "LA",
    "Maine": "ME", "Maryland": "MD", "Massachusetts": "MA", "Michigan": "MI", "Minnesota": "MN",
    "Mississippi": "MS", "Missouri": "MO", "Montana": "MT", "Nebraska": "NE", "Nevada": "NV",
    "New Hampshire": "NH", "New Jersey": "NJ", "New Mexico": "NM", "New York": "NY",
    "North Carolina": "NC", "North Dakota": "ND", "Ohio": "OH", "Oklahoma": "OK", "Oregon": "OR",
    "Pennsylvania": "PA", "Rhode Island": "RI", "South Carolina": "SC", "South Dakota": "SD",
    "Tennessee": "TN", "Texas": "TX", "Utah": "UT", "Vermont": "VT", "Virginia": "VA",
    "Washington": "WA", "West Virginia": "WV", "Wisconsin": "WI", "Wyoming": "WY"
  };
  return states[fullState] || fullState;
}

function formatPhone(phone) {
  return '+1' + phone.replace(/\D/g, '').slice(-10);
}

function formatDOB(dob) {
  const [year, month, day] = dob.split('-');
  return {
    dob_mm: parseInt(month),
    dob_dd: parseInt(day),
    dob_yyyy: parseInt(year)
  };
}

function formatGender(gender) {
  return gender.charAt(0).toUpperCase();
}

app.post('/submit-lead', async (req, res) => {
  const { phone, state, gender, dob } = req.body;

  const formattedPhone = formatPhone(phone);
  const formattedGender = formatGender(gender);
  const stateCode = stateAbbreviation(state);
  const { dob_mm, dob_dd, dob_yyyy } = formatDOB(dob);

  const pingUrl = `${TRACKDRIVE_PING_URL}?trackdrive_number=${encodeURIComponent(TRACKDRIVE_NUMBER)}&traffic_source_id=${TRAFFIC_SOURCE_ID}&state=${encodeURIComponent(stateCode)}&dob=${encodeURIComponent(dob)}&gender=${encodeURIComponent(formattedGender)}&caller_id=${encodeURIComponent(formattedPhone)}`;

  try {
    const pingResponse = await fetch(pingUrl);
    const pingResult = await pingResponse.json();

    console.log('📡 Full Ping Response:', pingResult);

    // If no buyer matched, show result to user
    if (!pingResult.try_all_buyers?.ping_id) {
      return res.status(200).json({
        message: 'Ping successful, but no matching buyers were found.',
        status: 'no_matching_buyer',
        raw: pingResult
      });
    }

    const ping_id = pingResult.try_all_buyers.ping_id;

    const postPayload = {
      caller_id: formattedPhone,
      state: stateCode,
      gender: formattedGender,
      dob_mm,
      dob_dd,
      dob_yyyy,
      traffic_source_id: TRAFFIC_SOURCE_ID,
      trackdrive_number: TRACKDRIVE_NUMBER,
      ping_id
    };

    const postResponse = await fetch(TRACKDRIVE_POST_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(postPayload)
    });

    const postResult = await postResponse.json();

    if (postResponse.ok && postResult.success) {
      return res.status(200).json({ message: 'Lead successfully posted.', raw: postResult });
    } else {
      return res.status(400).json({ message: 'Lead POST failed.', raw: postResult });
    }

  } catch (error) {
    console.error('❌ Error:', error);
    return res.status(500).json({ message: 'Server error.', error: error.message });
  }
});

app.listen(PORT, () => {
  console.log(`🚀 Server running at http://localhost:${PORT}`);
});
