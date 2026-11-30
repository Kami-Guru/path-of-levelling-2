import { useEffect, useState } from 'react';

export function AboutSettingsComponent() {
    const [version, setVersion] = useState('');
    useEffect(() => {
        window.electron.getAppVersion().then(setVersion);
    }, []);

    return (
        <div className="AboutSettingsWrapper">
            <h3>About</h3>
            <p>Path of Levelling 2 - A Levelling Overlay</p>
            <p>Documentation available <a href="https://kami-guru.github.io/path-of-levelling-2/">here</a></p>
            <p>Source code available <a href="https://github.com/Kami-Guru/path-of-levelling-2">here</a></p>
            <p></p>
            <p>Version {version}</p>
            <p>Created by Kami Guru</p>
            <p>Special thanks to Lolcohol for the layout images, and RayOfSunshine for the additional assets.</p>
        </div>
    );
}