import { LoadingScreen, PageLayout, useEdificeClient } from '@edifice.io/react';
import { Outlet } from 'react-router-dom';
import './root.css';

export const Root = () => {
  const { init } = useEdificeClient();

  if (!init) return <LoadingScreen position={false} />;

  return (
    <PageLayout>
      <PageLayout.Header />
      {/* TODO: restore the breadcrumb once it is fixed in edifice-frontend-framework
      {currentApp && (
        <PageLayout.Breadcrumb>
          <AppHeader>
            <Breadcrumb app={currentApp} />
          </AppHeader>
        </PageLayout.Breadcrumb>
      )} */}
      <PageLayout.Content>
        <Outlet />
      </PageLayout.Content>
    </PageLayout>
  );
};

export default Root;
