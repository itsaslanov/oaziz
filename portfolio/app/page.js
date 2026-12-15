'use client';

import UserComponent from '@/app/components/UserComponent';
import ExperienceComponent from '@/app/components/ExperienceComponent';
import WorkComponent from '@/app/components/WorkComponent';
import Footer from '@/app/components/Footer';
import SiteNav from '@/app/components/SiteNav';
import BackToTop from '@/app/components/BackToTop';
import { PortfolioDataProvider } from '@/app/context/PortfolioDataContext';
import { motion } from 'framer-motion';

export default function HomePage() {
  return (
    <>
    <PortfolioDataProvider>
      <SiteNav />
      <motion.div
        className="mx-auto w-full max-w-[800px] px-5 sm:px-6 lg:px-0"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <UserComponent />
        {/* <GithubContributions /> turned off my github contributions as privacy preference */}
        <ExperienceComponent />
        <WorkComponent />
        <Footer />
      </motion.div>
    </PortfolioDataProvider>
    {/* Outside the provider: its language-switch fade uses a transform,
        which would make this fixed button jump during a switch. */}
    <BackToTop />
    </>
  );
}
