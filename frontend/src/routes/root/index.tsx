import {
  AppHeader,
  Breadcrumb,
  Layout,
  LoadingScreen,
  useEdificeClient,
} from '@edifice.io/react';
import { Outlet } from 'react-router-dom';
import './root.css';

export const Root = () => {
  const { init, currentApp } = useEdificeClient();

  if (!init) return <LoadingScreen position={false} />;

  return (
    <Layout>
      {currentApp && (
        <AppHeader>
          <Breadcrumb app={currentApp} />
        </AppHeader>
      )}
      <div className="content">
        <Outlet />
      </div>
    </Layout>
  );
};

export default Root;
