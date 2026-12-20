import LocalNetworkBuilder from "./network-setup/LocalNetworkBuilder";
import SubnetLab from "./network-setup/SubnetLab";

export default function NetworkSetup() {
  return (
    <>
      <div className="intro">
        <h1>
          Network <em>Setup</em>
        </h1>
        <p>Build a local Ethernet network and test how devices communicate.</p>
      </div>
      <LocalNetworkBuilder />
      <details className="panel detail subnet-lab">
        <summary>IPv4 subnet practice</summary>
        <SubnetLab />
      </details>
    </>
  );
}
