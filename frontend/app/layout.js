import './globals.css';
import Navbar from './components/Navbar';

export const metadata = {
  title: 'SmartFarmer — Buy Directly From Farmers',
  description: 'A marketplace connecting local farmers with nearby buyers. No middlemen, fair prices, fresh produce.'
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <Navbar />
        {children}
      </body>
    </html>
  );
}
