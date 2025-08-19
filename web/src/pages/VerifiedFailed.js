// src/pages/VerifiedFailed.js

import React from 'react';
import { Link } from 'react-router-dom';

const VerifiedFailed = () => {
  return (
    <div style={styles.container}>
      <h1 style={styles.heading}>❌ Verification Failed</h1>
      <p style={styles.text}>
        The verification link is invalid or has expired. Please request a new one.
      </p>
      <Link to="/resend-verification" style={styles.button}>
        Resend Verification Email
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
    color: '#e74c3c'
  },
  text: {
    marginTop: '1rem',
    fontSize: '1.1rem'
  },
  button: {
    display: 'inline-block',
    marginTop: '2rem',
    padding: '0.7rem 1.5rem',
    backgroundColor: '#e74c3c',
    color: 'white',
    borderRadius: 5,
    textDecoration: 'none'
  }
};

export default VerifiedFailed;
