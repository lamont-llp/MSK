import Header from "./components/Header";
import Hero from "./components/Hero";
import About from "./components/About";
import Products from "./components/Products";
import Meaning from "./components/Meaning";
import Community from "./components/Community";
import Newsletter from "./components/Newsletter";
import Footer from "./components/Footer";
import CartCheckout from "./components/CartCheckout";
import { CartProvider } from "./cart/CartProvider";

function App() {
  return (
    <CartProvider>
      <div className="min-h-screen">
        <Header />
        <Hero />
        <About />
        <Products />
        <Meaning />
        <Community />
        <Newsletter />
        <Footer />
        <CartCheckout />
      </div>
    </CartProvider>
  );
}

export default App;
