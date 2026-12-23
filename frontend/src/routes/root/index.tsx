import {
  Breadcrumb,
  LoadingScreen,
  PageLayout,
  useEdificeClient,
} from '@edifice.io/react';
import { Outlet } from 'react-router-dom';
import './root.css';

export const Root = () => {
  const { init, currentApp } = useEdificeClient();

  if (!init) return <LoadingScreen position={false} />;

  return (
    <PageLayout>
      <PageLayout.Header />
      {currentApp && (
        <PageLayout.AppHeader>
          <Breadcrumb app={currentApp} />
        </PageLayout.AppHeader>
      )}
      <PageLayout.Content>
        <Outlet />
      </PageLayout.Content>
    </PageLayout>
  );
};

export default Root;
