import { shopColor } from "./useActiveShopColor";

// Use paths for the MDR lettering so the tab icon needs no fonts.
const color = shopColor.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
  <rect width="120" height="120" rx="19" fill="${color}"/>
  <g fill="#fff8e8" fill-rule="evenodd">
    <path d="M40 46C24 40 32 19 46 23C51 11 69 11 74 23C88 19 96 40 80 46L79 60C71 56 49 56 41 60Z
             M44 43C30 40 35 22 49 29C49 14 71 14 71 29C85 22 90 40 76 43L75 54C68 52 52 52 45 54Z"/>
    <path d="M42 62Q60 56 78 62V66Q60 60 42 66Z
             M60 24Q53 31 60 38Q67 31 60 24Z
             M50 33Q49 42 59 45Q59 37 50 33ZM70 33Q71 42 61 45Q61 37 70 33Z
             M50 42Q49 51 59 52Q59 45 50 42ZM70 42Q71 51 61 52Q61 45 70 42Z"/>
    <path d="M10 102V70H18L26 82L34 70H42V102H34V84L26 95L18 84V102Z
             M47 70H60C82 70 82 102 60 102H47ZM55 77V95H60C71 95 71 77 60 77Z
             M81 102V70H96C111 70 113 87 102 91L111 102H101L93 92H89V102Z
             M89 77V85H96C103 85 103 77 96 77Z"/>
  </g>
</svg>`;

export default `data:image/svg+xml,${encodeURIComponent(svg)}`;
