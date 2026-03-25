import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from '@/components/Layout';
import Home from '@/pages/Home';
import Merchant from '@/pages/Merchant';
import Payment from '@/pages/Payment';
import PaymentResult from '@/pages/PaymentResult';
import Withdraw from '@/pages/Withdraw';

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Layout />}>
          <Route index element={<Home />} />
          <Route path="merchant" element={<Merchant />} />
          <Route path="pay" element={<Payment />} />
          <Route path="result" element={<PaymentResult />} />
          <Route path="withdraw" element={<Withdraw />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;
