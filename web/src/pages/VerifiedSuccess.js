// src/pages/VerifiedSuccess.js

import React from 'react';
import { Link } from 'react-router-dom';

const VerifiedSuccess = () => {
  return (
    <div style={styles.container}>
      <h1 style={styles.heading}>✅ Email Verified</h1>
      <p style={styles.text}>
        Your email has been successfully verified. You can now log in to your account.
      </p>
      <Link to="/login" style={styles.button}>
        Go to Login
      </Link>
    </div>
  );
};

const styles = {
  container: {
    maxWidth: 500,
    margin: '5rem auto',
    textAlign: 'center',
    padding: '2rem',
    border: '1px solid #ccc',
    borderRadius: 10,
    boxShadow: '0 0 10px rgba(0,0,0,0.1)'
  },
  heading: {
    fontSize: '2rem',
    color: '#2ecc71'
  },
  text: {
    marginTop: '1rem',
    fontSize: '1.1rem'
  },
  button: {
    display: 'inline-block',
    marginTop: '2rem',
    padding: '0.7rem 1.5rem',
    backgroundColor: '#2ecc71',
    color: 'white',
    borderRadius: 5,
    textDecoration: 'none'
  }
};

export default VerifiedSuccess;
