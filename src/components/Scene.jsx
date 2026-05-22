import Earth from './Earth';
import Moon from './Moon';
import Lighting from './Lighting';
import CameraRig from './CameraRig';

/**
 * Scene orchestrator — composes all 3D elements.
 * Receives scrollProgress ref from parent and distributes to children.
 */
export default function Scene({ scrollProgress }) {
  return (
    <>
      <CameraRig scrollProgress={scrollProgress} />
      <Lighting scrollProgress={scrollProgress} />
      <Earth />
      <Moon />
    </>
  );
}
