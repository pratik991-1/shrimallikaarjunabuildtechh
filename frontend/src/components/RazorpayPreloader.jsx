import { useEffect } from 'react';
import { loadRazorpayScript } from '../utils/razorpay';

function RazorpayPreloader() {
  useEffect(() => {
    loadRazorpayScript();
  }, []);

  return null;
}

export default RazorpayPreloader;
